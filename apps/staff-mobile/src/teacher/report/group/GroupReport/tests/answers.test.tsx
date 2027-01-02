import { Alert } from 'react-native';
import { fireEvent, screen, waitFor } from 'expo-router/testing-library';
import { emptyContent, type ReportFormResponse, type ReportView } from '@ab/shared';
import { t } from '@ab/mobile-kit';
import { SENT_REPORT as SENT, withSibling } from '@ab/shared/testing';
import { mockCall } from '@ab/testing/mock-call';
import { formResponse, reportView } from '@/teacher/report/testing/fixtures';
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
const V2: Partial<ReportView> = { form_version: 2, content: emptyContent() };
const pressed = (label: string) => fireEvent.press(screen.getByText(label));

beforeEach(() => {
  mockApi.reset();
  ask.mockClear();
});

/** The first student's report on its way: a first send, or a correction of a sent one. */
async function sending(form: ReportFormResponse, label: string) {
  serveForm(mockApi, form);
  const send = heldSend(mockApi);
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
  const send = heldSend(mockApi);
  await openForm('s-1');
  await pressed(t.reports.v2.attendance.absent);
  await pressed(g.send.replace('{name}', JOSEPH));
  mockApi.onRead(() => new Promise(() => undefined));
  await send((s) => s.answer(reportView({ ...V2, ...SENT, attendance: 'absent' })));
  await waitFor(() => expect(student(`${JOSEPH} · ${g.sent}`)).toBeTruthy());
});
