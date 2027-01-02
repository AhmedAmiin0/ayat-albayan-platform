import { Alert } from 'react-native';
import { fireEvent, screen, waitFor } from 'expo-router/testing-library';
import { emptyContent, type ReportFormResponse, type ReportView } from '@ab/shared';
import { ApiError, t } from '@ab/mobile-kit';
import { SENT_REPORT as SENT, withSibling } from '@ab/shared/testing';
import { mockCall } from '@ab/testing/mock-call';
import { formResponse } from '@/teacher/report/testing/fixtures';
import { back, fillShown, openForm, serveForm, student } from './group-app.testing';
import { heldSend } from './held-send.testing';

// A later read brings a newer report than the one typed over.

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

const g = t.reports.group;
const JOSEPH = 'يوسف أحمد';
const ask = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
const V2: Partial<ReportView> = { form_version: 2, content: emptyContent(), attendance: 'absent' };
const ELSEWHERE = { ...SENT, version: 2, homework: 'من جهاز آخر', notes: 'من جهاز آخر' };
const conflict = new ApiError(409, { code: 'version_conflict' });
const box = (label: string) => screen.getByLabelText(label);
const type = (label: string, text: string) => fireEvent.changeText(box(label), text);
const serves = (form: ReportFormResponse) => mockApi.onRead(() => Promise.resolve(form));

beforeEach(() => {
  mockApi.reset();
  ask.mockClear();
});

/** One student's sent report, its correction typed. */
async function correcting(version: Partial<ReportView>, label: string) {
  serveForm(mockApi, formResponse({ ...SENT, ...version }));
  const settle = heldSend(mockApi);
  const page = await openForm(undefined, label);
  await fireEvent.press(screen.getByText(t.reports.edit));
  // The new form needs no more than its note here; the first one asks for every answer.
  if (version !== V2) await fillShown();
  await type(label, 'تصحيح');
  return { page, settle };
}

test.each([
  ['the first', {}, t.reports.homework],
  ['the new', V2, t.reports.v2.absentNote],
])('%s form, one student: a refused correction outlives the next read', async (_f, v, label) => {
  const { page, settle } = await correcting(v, label);
  await fireEvent.press(screen.getByText(t.reports.resubmit));
  await settle((s) => s.refuse(conflict));
  expect(await screen.findByText(t.reports.error.version_conflict)).toBeTruthy();
  serves(formResponse({ ...v, ...ELSEWHERE }));
  await page.readAgain();
  expect(await screen.findByText(t.reports.overtaken)).toBeTruthy();
  expect(box(label).props.value).toBe('تصحيح');
  expect(screen.queryByText(/أُرسل التقرير/)).toBeNull();
  await back();
  expect(ask.mock.calls.at(-1)?.[1]).toBe(t.reports.v2.leave.body);
});

test('a correction not sent yet: the page says at once that a newer report is there', async () => {
  const { page } = await correcting({}, t.reports.homework);
  serves(formResponse(ELSEWHERE));
  await page.readAgain();
  expect(await screen.findByText(t.reports.overtaken)).toBeTruthy();
  expect(box(t.reports.homework).props.value).toBe('تصحيح');
});

test('nothing typed: the form starts again from the newer report', async () => {
  serveForm(mockApi, formResponse(SENT));
  const page = await openForm(undefined, t.reports.homework);
  serves(formResponse(ELSEWHERE));
  await page.readAgain();
  await waitFor(() => expect(box(t.reports.homework).props.value).toBe('من جهاز آخر'));
  expect(screen.queryByText(t.reports.overtaken)).toBeNull();
});

test('an answer that was lost: newer words stay, and the row calls them a correction', async () => {
  serveForm(mockApi, withSibling(formResponse()));
  const settle = heldSend(mockApi);
  const page = await openForm('s-1');
  await fillShown();
  await fireEvent.press(screen.getByText(g.send.replace('{name}', JOSEPH)));
  await settle((s) => s.refuse(new TypeError('Network request failed')));
  await type(t.reports.homework, 'done وأكثر');
  serves(withSibling(formResponse({ ...SENT, homework: 'done' }), SENT));
  await page.readAgain();
  await waitFor(() => expect(student(`${JOSEPH} · ${g.edited}`)).toBeTruthy());
  expect(box(t.reports.homework).props.value).toBe('done وأكثر');
  await back();
  expect(ask.mock.calls.at(-1)?.[1]).toBe(g.leave.editBody.one.replace('{names}', JOSEPH));
});

test('a first send refused for good: leaving asks by the name, before any other send', async () => {
  serveForm(mockApi, withSibling(formResponse()));
  const settle = heldSend(mockApi);
  await openForm('s-1');
  await fillShown();
  await fireEvent.press(screen.getByText(g.send.replace('{name}', JOSEPH)));
  await settle((s) => s.refuse(conflict));
  await screen.findByText(t.reports.error.version_conflict);
  expect(student(`${JOSEPH} · ${g.missing}`)).toBeTruthy();
  await back();
  expect(ask.mock.calls.at(-1)?.[1]).toBe(g.leave.body.one.replace('{names}', JOSEPH));
  expect(ask.mock.calls.at(-1)?.[2]?.[1]?.text).toBe(g.leave.failedStay);
});

test.each([
  ['the first', {}, t.reports.homework],
  ['the new', V2, t.reports.v2.absentNote],
])('%s form: the time ran out over a correction, and the form says so', async (_f, v, label) => {
  const { page } = await correcting(v, label);
  expect(screen.queryByText(t.reports.editLate)).toBeNull();
  serves(formResponse({ ...SENT, ...v, can_edit: false }));
  await page.readAgain();
  expect(await screen.findByText(t.reports.editLate)).toBeTruthy();
  expect(box(label).props.value).toBe('تصحيح');
});

test('the time ran out and nothing was typed: no such sentence', async () => {
  serveForm(mockApi, formResponse({ ...SENT, can_edit: false }));
  await openForm(undefined, t.reports.homework);
  expect(screen.queryByText(t.reports.editLate)).toBeNull();
});
