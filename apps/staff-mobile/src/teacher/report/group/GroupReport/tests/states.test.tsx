import { Alert } from 'react-native';
import { act, fireEvent, screen, waitFor } from 'expo-router/testing-library';
import { t } from '@ab/mobile-kit';
import { SENT_REPORT as SENT, withSibling } from '@ab/shared/testing';
import { mockCall } from '@ab/testing/mock-call';
import { formResponse } from '@/teacher/report/testing/fixtures';
import { back, fillShown, go, openForm, serveForm, shown, student } from './group-app.testing';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

const g = t.reports.group;
const ask = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
const asked = () => ask.mock.calls.at(-1)?.slice(0, 2);
const stay = () => act(async () => ask.mock.calls.at(-1)?.[2]?.[1]?.onPress?.());

/** A send stays on its way until the test refuses it. */
function heldSend() {
  const held: ((e: Error) => void)[] = [];
  mockApi.onWrite(
    ({ method }) =>
      new Promise((_answer, refuse) => {
        if (method === 'POST') held.push(refuse);
      }),
  );
  return async () => {
    await waitFor(() => expect(held).toHaveLength(1));
    await act(async () => held[0]?.(new TypeError('Network request failed')));
  };
}
async function send(name: string) {
  await fillShown();
  await fireEvent.press(screen.getByText(g.send.replace('{name}', name)));
}

beforeEach(() => {
  mockApi.reset();
  ask.mockClear();
});

test('a send on its way shows as such, and leaving asks about the other student only', async () => {
  serveForm(mockApi, withSibling(formResponse()));
  heldSend();
  await openForm();
  await send('يوسف أحمد');
  await waitFor(() => expect(student(`يوسف أحمد · ${g.sending}`)).toBeTruthy());
  await back();
  expect(asked()).toEqual([g.leave.title.one, g.leave.body.one.replace('{names}', 'آية')]);
});

test('a send that failed: a line names the student; leaving asks, staying opens that form', async () => {
  serveForm(mockApi, withSibling(formResponse()));
  const refuse = heldSend();
  await openForm();
  await send('يوسف أحمد');
  await refuse();
  expect(
    await screen.findByText(g.failedLine.one.replace('{names}', 'يوسف أحمد')),
  ).toBeTruthy();
  expect(student(`يوسف أحمد · ${g.failed}`)).toBeTruthy();
  await go('آية');
  await back();
  expect(asked()?.[1]).toBe(g.leave.body.one.replace('{names}', 'يوسف أحمد'));
  expect(ask.mock.calls.at(-1)?.[2]?.[1]?.text).toBe(g.leave.failedStay);
  await stay();
  expect(shown('يوسف أحمد')).toBeTruthy();
});

test('a correction not sent: a state of its own, named on leaving, and staying opens it', async () => {
  serveForm(mockApi, withSibling(formResponse(SENT), SENT));
  await openForm('s-1');
  await fireEvent.press(screen.getByText(t.reports.edit));
  await fireEvent.changeText(screen.getByLabelText(t.reports.homework), 'تصحيح');
  await waitFor(() => expect(student(`يوسف أحمد · ${g.edited}`)).toBeTruthy());
  await go('آية');
  await back();
  expect(asked()).toEqual([
    g.leave.editTitle,
    g.leave.editBody.one.replace('{names}', 'يوسف أحمد'),
  ]);
  await stay();
  expect(shown('يوسف أحمد')).toBeTruthy();
});

test('the status region is there while it is empty', async () => {
  serveForm(mockApi, withSibling(formResponse()));
  await openForm();
  expect(screen.getByTestId('send-status')).toBeEmptyElement();
  expect(screen.getByTestId('send-status').props.accessibilityLiveRegion).toBe('polite');
});
