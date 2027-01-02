import type { ReportFormResponse } from '@ab/shared';
import { act, fireEvent, screen, waitFor } from 'expo-router/testing-library';
import { router } from 'expo-router';
import { t } from '@ab/mobile-kit';
import { withSibling } from '@ab/shared/testing';
import { mockCall } from '@ab/testing/mock-call';
import { formResponse } from '@/teacher/report/testing/fixtures';
import { fillShown, ME, openForm, serveForm } from './group-app.testing';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

const g = t.reports.group;
const homework = () => screen.getByLabelText(t.reports.homework);
const serve = (forms: Record<string, ReportFormResponse>) =>
  mockApi.onRead(({ path }) => Promise.resolve(forms[path.split('/')[2] ?? ''] ?? ME));

/** The form of another lesson of the same students. */
function another(form: ReportFormResponse): ReportFormResponse {
  const entries = form.entries.map((e) => ({
    ...e,
    report: { ...e.report, id: `${e.report.id}-2`, lesson_id: 'l-2' },
  }));
  return { ...form, lesson: { ...form.lesson, id: 'l-2' }, entries };
}

beforeEach(() => mockApi.reset());

test('one student left, then two again: the form keeps what was typed', async () => {
  serveForm(mockApi, withSibling(formResponse()));
  const app = await openForm();
  await fireEvent.changeText(homework(), 'الملك 6-10');
  serve({ 'l-1': formResponse() });
  await app.readAgain();
  await waitFor(() => expect(screen.queryByLabelText(g.label)).toBeNull());
  expect(screen.getByRole('header', { name: t.reports.formTitle })).toBeTruthy();
  expect(homework().props.value).toBe('الملك 6-10');
  serve({ 'l-1': withSibling(formResponse()) });
  await app.readAgain();
  expect(await screen.findByLabelText(g.label)).toBeTruthy();
  expect(homework().props.value).toBe('الملك 6-10');
});

test('what was sent belongs to its lesson: the next lesson’s form starts from nothing', async () => {
  const form = withSibling(formResponse());
  serveForm(mockApi, form);
  await openForm();
  await fillShown();
  await fireEvent.press(screen.getByText(g.send.replace('{name}', 'يوسف أحمد')));
  expect(await screen.findByText(/^تم استلام تقرير يوسف أحمد/)).toBeTruthy();
  serve({ 'l-1': form, 'l-2': another(form) });
  await act(async () => {
    router.setParams({ lessonId: 'l-2' });
    await Promise.resolve();
  });
  expect(await screen.findByText('أُرسل 0 من 2')).toBeTruthy();
  expect(screen.queryByText(/^تم استلام تقرير يوسف أحمد/)).toBeNull();
});
