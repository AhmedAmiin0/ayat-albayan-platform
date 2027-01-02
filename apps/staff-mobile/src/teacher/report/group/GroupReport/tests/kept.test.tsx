import AsyncStorage from '@react-native-async-storage/async-storage';
import type { ReportView } from '@ab/shared';
import { act, fireEvent, screen, waitFor } from 'expo-router/testing-library';
import { t } from '@ab/mobile-kit';
import { SENT_REPORT as SENT, withSibling } from '@ab/shared/testing';
import { mockCall } from '@ab/testing/mock-call';
import { readStoredDraft } from '@/teacher/report/drafts';
import { formResponse, reportView } from '@/teacher/report/testing/fixtures';
import { go, openForm, serveForm } from './group-app.testing';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

const homework = () => screen.getByLabelText(t.reports.homework);
const type = (text: string) => fireEvent.changeText(homework(), text);
const drafts = () => mockApi.writes().filter((r) => r.method === 'PUT');

beforeEach(async () => {
  mockApi.reset();
  await AsyncStorage.clear();
});

test('typed, changed at once, back: the text is there, and is saved for its own student', async () => {
  serveForm(mockApi, withSibling(formResponse()));
  await openForm();
  await type('الملك 6-10');
  await go('آية');
  expect(homework().props.value).toBe('');
  await waitFor(() => expect(drafts()).toHaveLength(1), { timeout: 3000 });
  expect(drafts()[0]).toMatchObject({
    path: '/reports/r-1/draft',
    body: { homework: 'الملك 6-10' },
  });
  await go('يوسف أحمد');
  expect(homework().props.value).toBe('الملك 6-10');
});

test('with the save still on its way', async () => {
  serveForm(mockApi, withSibling(formResponse()));
  let answer: (view: ReportView) => void = () => undefined;
  mockApi.onWrite(() => new Promise<ReportView>((resolve) => (answer = resolve)));
  await openForm();
  await type('النبأ');
  await waitFor(() => expect(drafts()).toHaveLength(1), { timeout: 3000 });
  await go('آية');
  await act(async () => answer(reportView({ homework: 'النبأ' })));
  await go('يوسف أحمد');
  expect(homework().props.value).toBe('النبأ');
});

test('offline: the text stays in the form and on the phone', async () => {
  serveForm(mockApi, withSibling(formResponse()));
  mockApi.onWrite(async () => {
    throw new TypeError('Network request failed');
  });
  await openForm();
  await type('عبس');
  await go('آية');
  await waitFor(async () => expect((await readStoredDraft('r-1'))?.body).toContain('عبس'), {
    timeout: 3000,
  });
  await go('يوسف أحمد');
  expect(homework().props.value).toBe('عبس');
  expect(await readStoredDraft('r-2')).toBeNull();
});

test('an open edit of a sent report stays open with what was typed', async () => {
  serveForm(mockApi, withSibling(formResponse(SENT)));
  await openForm('s-1');
  await fireEvent.press(screen.getByText(t.reports.edit));
  await type('تصحيح');
  await go('آية');
  await go('يوسف أحمد');
  expect(homework().props.value).toBe('تصحيح');
  expect(screen.getByText(t.reports.group.resend.replace('{name}', 'يوسف أحمد'))).toBeTruthy();
});
