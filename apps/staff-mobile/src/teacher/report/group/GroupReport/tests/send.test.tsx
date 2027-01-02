import { Alert, type AlertButton } from 'react-native';
import { act, fireEvent, screen, waitFor } from 'expo-router/testing-library';
import { t } from '@ab/mobile-kit';
import { SENT_REPORT as SENT, withSibling } from '@ab/shared/testing';
import { mockCall } from '@ab/testing/mock-call';
import * as a11y from '@/core/lib/a11y-focus';
import { formResponse } from '@/teacher/report/testing/fixtures';
import { back, fillShown, openForm, serveForm, shown } from './group-app.testing';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

const g = t.reports.group;
const posts = () =>
  mockApi
    .writes()
    .filter((r) => r.method === 'POST')
    .map((r) => r.path);
const ask = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
const focus = jest.spyOn(a11y, 'focusNode').mockReturnValue(true);
const answer = (label: string) =>
  act(async () => {
    const buttons: AlertButton[] = ask.mock.calls.at(-1)?.[2] ?? [];
    buttons.find((b) => b.text === label)?.onPress?.();
  });
async function sendShown(name: string) {
  await fillShown();
  await fireEvent.press(screen.getByText(g.send.replace('{name}', name)));
}

beforeEach(() => {
  mockApi.reset();
  ask.mockClear();
  focus.mockClear();
});

test('first sent: says for whom and who is left; the next form opens by itself with the focus', async () => {
  serveForm(mockApi, withSibling(formResponse()));
  await openForm();
  await sendShown('يوسف أحمد');
  expect(await screen.findByText(/^تم استلام تقرير يوسف أحمد.* بقي تقرير آية\.$/)).toBeTruthy();
  expect(shown('آية')).toBeTruthy();
  expect(shown('يوسف أحمد')).toBeNull();
  expect(focus).toHaveBeenCalledTimes(1);
  expect(posts()).toEqual(['/reports/r-1/submit']);
});

test('last sent: says the reports of all students are sent', async () => {
  serveForm(mockApi, withSibling(formResponse(SENT)));
  await openForm();
  await sendShown('آية');
  expect(await screen.findByText(new RegExp(g.allSent))).toBeTruthy();
  expect(screen.getByText('أُرسل 2 من 2')).toBeTruthy();
  expect(posts()).toEqual(['/reports/r-2/submit']);
});

test('leaving after one of two: asks who is missing; «write it now» stays on that form', async () => {
  serveForm(mockApi, withSibling(formResponse(SENT)));
  const app = await openForm('s-1');
  await back();
  expect(ask).toHaveBeenCalledTimes(1);
  expect(ask.mock.calls[0]?.slice(0, 2)).toEqual([g.leave.title.one, 'لم يُرسل بعد تقرير آية.']);
  await answer(g.leave.stay.one);
  expect(app.pathname()).toBe('/teacher/reports/l-1');
  expect(shown('آية')).toBeTruthy();
});

test('«later» leaves, and is not asked again', async () => {
  serveForm(mockApi, withSibling(formResponse(SENT)));
  const app = await openForm();
  await back();
  await answer(g.leave.leave);
  await waitFor(() => expect(app.pathname()).toBe('/teacher/reports'));
  expect(ask).toHaveBeenCalledTimes(1);
});

test.each([
  ['before any was sent', {}, {}],
  ['with everything sent', SENT, SENT],
])('leaving %s asks nothing', async (_when, first, second) => {
  serveForm(mockApi, withSibling(formResponse(first), second));
  const app = await openForm();
  await back();
  expect(ask).not.toHaveBeenCalled();
  expect(app.pathname()).toBe('/teacher/reports');
});
