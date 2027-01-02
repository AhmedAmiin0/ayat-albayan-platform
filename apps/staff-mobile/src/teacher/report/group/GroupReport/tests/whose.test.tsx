import { emptyContent, type ReportView } from '@ab/shared';
import { fireEvent, screen, within } from 'expo-router/testing-library';
import { t } from '@ab/mobile-kit';
import { SENT_REPORT as SENT, withSibling } from '@ab/shared/testing';
import { mockCall } from '@ab/testing/mock-call';
import { formResponse } from '@/teacher/report/testing/fixtures';
import { go, openForm, serveForm, shown } from './group-app.testing';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

const g = t.reports.group;
const V2: Partial<ReportView> = { form_version: 2, content: emptyContent() };

beforeEach(() => mockApi.reset());

test.each([
  ['the first form', {}],
  ['the new form', V2],
])('%s: the title over the scroll and the send button name the open student', async (_f, form) => {
  serveForm(mockApi, withSibling(formResponse(form)));
  await openForm();
  const scrolled = within(screen.getByTestId('report-scroll'));
  expect(shown('يوسف أحمد')).toBeTruthy();
  expect(scrolled.queryByRole('header', { name: 'تقرير يوسف أحمد' })).toBeNull();
  expect(screen.getByText(g.send.replace('{name}', 'يوسف أحمد'))).toBeTruthy();
  await go('آية');
  expect(shown('آية')).toBeTruthy();
  expect(screen.getByText(g.send.replace('{name}', 'آية'))).toBeTruthy();
});

test('a correction: the button names whose', async () => {
  serveForm(mockApi, withSibling(formResponse(SENT)));
  await openForm('s-1');
  await fireEvent.press(screen.getByText(t.reports.edit));
  expect(screen.getByText(g.resend.replace('{name}', 'يوسف أحمد'))).toBeTruthy();
});
