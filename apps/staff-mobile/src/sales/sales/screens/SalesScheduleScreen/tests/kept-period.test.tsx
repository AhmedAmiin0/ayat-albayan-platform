import { setViewerPersonTz } from '@ab/client-core';
import { fireEvent, screen } from '@testing-library/react-native';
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

const LESSON = scheduleLesson({
  id: 'l1',
  starts_at: '2026-12-03T10:00:00.000Z',
  ends_at: '2026-12-03T10:30:00.000Z',
  students: [{ id: 'st1', code: 'AB-0001', name: 'Student A' }],
});
// The Cairo midnight of Saturday 28 November opens both the week of 3 December and its month.
const SHOWN = 'from=2026-11-27T22';
const never = () => new Promise<never>(() => undefined);

beforeEach(() => {
  mockApi.reset('read');
  salesScheduleView.setState({ period: 'week' });
  setViewerPersonTz('Africa/Cairo');
  fakeNow(new Date('2026-12-03T08:00:00.000Z'));
  mockApi.onRead(async ({ path }) => {
    if (path === '/sales/teachers') return [teacher()];
    if (path.includes(SHOWN)) return { from: '', to: '', lessons: [LESSON] };
    if (path.startsWith('/sales/schedule/range')) return never();
    throw new ApiError(404);
  });
});
afterEach(() => {
  jest.useRealTimers();
  setViewerPersonTz(null);
});

test('stepping the week keeps the last week on screen under «updating» while the next loads', async () => {
  await renderWithQuery(<SalesScheduleScreen />, confirmingQueryClient());
  await screen.findByRole('button', { name: /^Student A / });
  await fireEvent.press(screen.getByRole('button', { name: t.schedule.nextWeek }));
  expect(await screen.findByTestId('pane-note')).toHaveTextContent(t.scheduleViews.updating);
  expect(screen.getByRole('button', { name: /^Student A / })).toBeTruthy();
  expect(screen.queryByText(t.common.loading)).toBeNull();
  expect(screen.queryByText(t.schedule.empty)).toBeNull();
});

test('stepping the month keeps the last month’s days and lessons while the next loads', async () => {
  salesScheduleView.setState({ period: 'month' });
  await renderWithQuery(<SalesScheduleScreen />, confirmingQueryClient());
  expect(await screen.findByTestId('calendar-day-2026-12-03')).toHaveTextContent(/Student/);
  await fireEvent.press(screen.getByRole('button', { name: t.teacherSchedule.nextMonth }));
  expect(await screen.findByTestId('pane-note')).toHaveTextContent(t.scheduleViews.updating);
  expect(screen.getByTestId('calendar-day-2026-12-03')).toHaveTextContent(/Student/);
  expect(screen.queryByText(t.teacherSchedule.noLessonsMonth)).toBeNull();
});
