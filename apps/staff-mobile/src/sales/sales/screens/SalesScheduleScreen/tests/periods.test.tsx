import { setViewerPersonTz } from '@ab/client-core';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { ApiError, t } from '@ab/mobile-kit';
import { salesScheduleView } from '@/calendar';
import { fakeNow } from '@/test/fake-now';
import { confirmingQueryClient, renderWithQuery } from '@/test/query';
import { scheduleLesson, teacher } from '@/sales/sales/testing/fixtures';
import { SalesScheduleScreen } from '@/sales/sales/screens/SalesScheduleScreen';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), back: jest.fn() },
  useLocalSearchParams: () => ({}),
}));

// Thursday 3 December 2026 at 23:30 in Cairo (UTC+2), already 00:30 Friday in Riyadh.
const LATE = scheduleLesson({
  id: 'late',
  starts_at: '2026-12-03T21:30:00.000Z',
  ends_at: '2026-12-03T22:00:00.000Z',
  students: [{ id: 'st1', code: 'AB-0001', name: 'Student A' }],
});
const range = (path: string) => path.startsWith('/sales/schedule/range');

beforeEach(() => {
  mockApi.reset('read');
  salesScheduleView.setState({ period: 'day' });
  setViewerPersonTz('Africa/Cairo');
  fakeNow(new Date('2026-12-03T10:00:00.000Z'));
  mockApi.onRead(async ({ path }) => {
    if (path === '/sales/teachers') return [teacher()];
    if (range(path)) return { from: '', to: '', lessons: [LATE] };
    if (path.startsWith('/sales/schedule?')) return { date: '2026-12-03', lessons: [] };
    throw new ApiError(404);
  });
});
afterEach(() => {
  jest.useRealTimers();
  setViewerPersonTz(null);
});

test('the week reads the viewer’s Saturday-to-Saturday once and puts a lesson on her day', async () => {
  const client = confirmingQueryClient();
  await renderWithQuery(<SalesScheduleScreen />, client);
  await fireEvent.press(await screen.findByRole('radio', { name: t.schedule.viewWeek }));
  // Cairo midnights of Saturday 28 November and Saturday 5 December.
  expect(mockApi.reads().map((r) => r.path)).toContainEqual(
    '/sales/schedule/range?from=2026-11-27T22%3A00%3A00.000Z&to=2026-12-04T22%3A00%3A00.000Z',
  );
  const block = await screen.findByRole('button', { name: /^Student A .*الخميس 3 ديسمبر/ });
  const query = client.getQueryCache().findAll({ queryKey: ['sales', 'schedule', 'range'] });
  expect(query[0]?.observers[0]?.options.refetchInterval).toBeUndefined();
  await fireEvent.press(block);
  expect(await screen.findByRole('header', { name: 'Student A' })).toBeTruthy();
});

test('the month: a day opens that day; the period is remembered', async () => {
  await renderWithQuery(<SalesScheduleScreen />, confirmingQueryClient());
  await fireEvent.press(await screen.findByRole('radio', { name: t.schedule.viewMonth }));
  expect(await screen.findByTestId('calendar-month-scroll')).toBeTruthy();
  expect(salesScheduleView.getState().period).toBe('month');
  expect(screen.getByTestId('calendar-day-2026-12-03')).toHaveTextContent(/Student/);
  await act(() => fireEvent.press(screen.getByTestId('calendar-day-2026-12-15')));
  expect(screen.getByRole('radio', { name: t.schedule.viewDay, checked: true })).toBeTruthy();
  expect(mockApi.reads().map((r) => r.path)).toContainEqual('/sales/schedule?date=2026-12-15');
});
