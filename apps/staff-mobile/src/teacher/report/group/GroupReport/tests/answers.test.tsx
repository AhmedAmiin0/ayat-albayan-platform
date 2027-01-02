import { Alert } from 'react-native';
import { act, fireEvent, screen, waitFor } from 'expo-router/testing-library';
import { emptyContent, type ReportFormResponse, type ReportView } from '@ab/shared';
import { ApiError, t } from '@ab/mobile-kit';
import { SENT_REPORT as SENT, withSibling } from '@ab/shared/testing';
import { heldCalls } from '@ab/testing/held-calls';
import { mockCall } from '@ab/testing/mock-call';
import { formResponse, reportView } from '@/teacher/report/testing/fixtures';
import { back, fillShown, openForm, serveForm, student } from './group-app.testing';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

const g = t.reports.group;
const JOSEPH = 'يوسف أحمد';
const ask = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
const V2: Partial<ReportView> = { form_version: 2, content: emptyContent() };
const pressed = (label: string) => fireEvent.press(screen.getByText(label));
const reads = () => mockApi.reads().filter((r) => r.path === '/lessons/l-1/report-form');
const serveNext = (form: ReportFormResponse) => mockApi.onRead(() => Promise.resolve(form));

beforeEach(() => {
  mockApi.reset();
  ask.mockClear();
});

/** The api keeps every write waiting; `settle` ends the send once it is there. */
function heldSend() {
  const calls = heldCalls();
  mockApi.onWrite(({ method }) => (method === 'POST' ? calls.hold() : heldCalls().hold()));
  return async (settle: (send: typeof calls) => void) => {
    await waitFor(() => expect(calls.waiting()).toBe(1));
    await act(async () => {
      settle(calls);
      await Promise.resolve();
    });
  };
}

/** The first student's report on its way: a first send, or a correction of a sent one. */
async function sending(form: ReportFormResponse, label: string) {
  serveForm(mockApi, form);
  const send = heldSend();
  await openForm('s-1');
  if (label === g.resend) await pressed(t.reports.edit);
  await fillShown();
  await pressed(label.replace('{name}', JOSEPH));
  await waitFor(() => expect(student(`${JOSEPH} · ${g.sending}`)).toBeTruthy());
  return send;
}

test('a correction on its way is not sent yet: leaving asks by the name', async () => {
  await sending(withSibling(formResponse(SENT), SENT), g.resend);
  await back();
  expect(ask.mock.calls.at(-1)?.[1]).toBe(g.leave.editBody.one.replace('{names}', JOSEPH));
});

test.each([
  ['a first send', {}, g.send],
  ['a correction', SENT, g.resend],
])('%s received while the lists are still read: sent, not «sending»', async (_w, over, label) => {
  const send = await sending(withSibling(formResponse(over), SENT), label);
  mockApi.onRead(() => new Promise(() => undefined));
  await send((s) => s.answer({ ...reportView(SENT), version: 2 }));
  await waitFor(() => expect(student(`${JOSEPH} · ${g.sent}`)).toBeTruthy());
});

test('an absence on the new form, received while the lists are still read: sent', async () => {
  serveForm(mockApi, withSibling(formResponse(V2), SENT));
  const send = heldSend();
  await openForm('s-1');
  await pressed(t.reports.v2.attendance.absent);
  await pressed(g.send.replace('{name}', JOSEPH));
  mockApi.onRead(() => new Promise(() => undefined));
  await send((s) => s.answer(reportView({ ...V2, ...SENT, attendance: 'absent' })));
  await waitFor(() => expect(student(`${JOSEPH} · ${g.sent}`)).toBeTruthy());
});

test.each([
  ['sent from another device', new ApiError(409, { code: 'version_conflict' })],
  ['received, its answer lost', new TypeError('Network request failed')],
])('refused, but %s: the page shows the report the server has', async (_why, error) => {
  const send = await sending(withSibling(formResponse()), g.send);
  serveNext(withSibling(formResponse({ ...SENT, homework: 'من الخادم' })));
  await send((s) => s.refuse(error));
  await waitFor(() => expect(student(`${JOSEPH} · ${g.sent}`)).toBeTruthy());
  expect(screen.getByLabelText(t.reports.homework).props.value).toBe('من الخادم');
});

test('a lesson called off: said once, and never to send it again', async () => {
  const form = withSibling(formResponse());
  const send = await sending(form, g.send);
  serveNext({ ...form, submit_block: 'lesson_cancelled' });
  await send((s) => s.refuse(new ApiError(409, { code: 'lesson_cancelled' })));
  await waitFor(() => expect(reads()).toHaveLength(2));
  expect(await screen.findAllByText(t.reports.error.lesson_cancelled)).toHaveLength(1);
  expect(screen.queryByText(g.failedLine.one.replace('{names}', JOSEPH))).toBeNull();
});
