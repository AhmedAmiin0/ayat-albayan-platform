import { Alert } from 'react-native';
import { fireEvent, screen, waitFor } from 'expo-router/testing-library';
import { emptyContent, type ReportFormResponse, type ReportView } from '@ab/shared';
import { ApiError, t } from '@ab/mobile-kit';
import { SENT_REPORT as SENT, withSibling } from '@ab/shared/testing';
import { mockCall } from '@ab/testing/mock-call';
import { formResponse } from '@/teacher/report/testing/fixtures';
import { back, fillShown, openForm, serveForm, student } from './group-app.testing';
import { heldSend } from './held-send.testing';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

const g = t.reports.group;
const JOSEPH = 'يوسف أحمد';
const ask = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
const V2: Partial<ReportView> = { form_version: 2, content: emptyContent(), attendance: 'absent' };
const ELSEWHERE = { ...SENT, version: 2, homework: 'من جهاز آخر' };
const conflict = new ApiError(409, { code: 'version_conflict' });
const calledOff = new ApiError(409, { code: 'lesson_cancelled' });
const reads = () => mockApi.reads().filter((r) => r.path === '/lessons/l-1/report-form');
const textOf = (label: string) => screen.getByLabelText(label).props.value;
const type = (label: string, text: string) =>
  fireEvent.changeText(screen.getByLabelText(label), text);
const pressed = (label: string) =>
  fireEvent.press(screen.getByText(label.replace('{name}', JOSEPH)));
const lineOf = (forms: { one: string }) => screen.queryByText(forms.one.replace('{names}', JOSEPH));

beforeEach(() => {
  mockApi.reset();
  ask.mockClear();
});

/** The open form with a send held; from then on the server holds another report for it. */
async function opened(form: ReportFormResponse) {
  serveForm(mockApi, form);
  const send = heldSend(mockApi);
  await openForm('s-1');
  mockApi.onRead(() => Promise.resolve(withSibling(formResponse(ELSEWHERE))));
  return (error: Error) => send((s) => s.refuse(error));
}

/** A correction of the sent report, on its way. */
async function correcting() {
  const refuse = await opened(withSibling(formResponse(SENT), SENT));
  await pressed(t.reports.edit);
  await fillShown();
  await type(t.reports.homework, 'تصحيح');
  await pressed(g.resend);
  await waitFor(() => expect(student(`${JOSEPH} · ${g.sending}`)).toBeTruthy());
  return refuse;
}

/** The reason is on the page once, no line says to send again and the form was read once. */
async function refusedFor(reason: string) {
  expect(await screen.findAllByText(reason)).toHaveLength(1);
  expect(screen.queryByRole('tab', { name: new RegExp(g.failed) })).toBeNull();
  expect([lineOf(g.failedLine), lineOf(g.failedEdit)]).toEqual([null, null]);
  expect(reads()).toHaveLength(1);
}

test.each([
  ['another device sent it', conflict, t.reports.error.version_conflict],
  ['the lesson was called off', calledOff, t.reports.error.lesson_cancelled],
])('a first send, %s: the text stays, the reason once', async (_why, error, reason) => {
  const refuse = await opened(withSibling(formResponse()));
  await fillShown();
  await pressed(g.send);
  await refuse(error);
  await refusedFor(reason);
  expect(textOf(t.reports.homework)).toBe('done');
});

test('the new form: the same', async () => {
  const refuse = await opened(withSibling(formResponse(V2)));
  await type(t.reports.v2.absentNote, 'هنا');
  await pressed(g.send);
  await refuse(conflict);
  await refusedFor(t.reports.error.version_conflict);
  expect(textOf(t.reports.v2.absentNote)).toBe('هنا');
});

test('a lost answer: words typed after it stay, also when the next send is refused', async () => {
  const refuse = await opened(withSibling(formResponse()));
  await fillShown();
  await pressed(g.send);
  await refuse(new TypeError('Network request failed'));
  await waitFor(() => expect(lineOf(g.failedLine)).toBeTruthy());
  await type(t.reports.homework, 'done كلمتان أخريان');
  expect(textOf(t.reports.homework)).toBe('done كلمتان أخريان');
  expect(lineOf(g.failedLine)).toBeTruthy();
  await pressed(g.send);
  await refuse(conflict);
  await refusedFor(t.reports.error.version_conflict);
  expect(textOf(t.reports.homework)).toBe('done كلمتان أخريان');
});

test('a correction: it stays, and leaving asks by the name', async () => {
  const refuse = await correcting();
  await refuse(conflict);
  await refusedFor(t.reports.error.version_conflict);
  expect(textOf(t.reports.homework)).toBe('تصحيح');
  await back();
  expect(ask.mock.calls.at(-1)?.[1]).toBe(g.leave.editBody.one.replace('{names}', JOSEPH));
});

test('a correction refused while the question is open: the page does not leave', async () => {
  const refuse = await correcting();
  await back();
  expect(ask).toHaveBeenCalledTimes(1);
  await refuse(conflict);
  await waitFor(() => expect(student(`${JOSEPH} · ${g.edited}`)).toBeTruthy());
  expect(screen.queryByText('reports-list')).toBeNull();
  expect(textOf(t.reports.homework)).toBe('تصحيح');
});
