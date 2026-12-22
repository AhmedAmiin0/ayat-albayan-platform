import type { LessonView } from '@ab/schedule';
import { fireEvent, screen } from '@testing-library/react-native';
import { GRID } from '@/edit-time/testing/fixtures';
import { ApiError, t } from '@ab/mobile-kit';
import { renderWithQuery } from '@/test/query';
import { DayScheduleScreen } from '@/calendar/screens/DayScheduleScreen/DayScheduleScreen';
import { answeredOverview, OVERVIEW, THIS_WEEK } from '@/calendar/overview/overview-fixtures';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({ router: { back: jest.fn(), push: jest.fn() } }));

beforeEach(() => {
  jest.clearAllMocks();
  // The API offers the time edit on the pending lesson only (an admin's move).
  const lessons = OVERVIEW.lessons.map((l): LessonView =>
    l.id === 'l-pending' ? { ...l, time_edit_mode: 'move' } : l,
  );
  mockApi.onRead(async ({ path }) => {
    if (path === THIS_WEEK) return answeredOverview({ ...OVERVIEW, lessons });
    if (path.startsWith('/lessons/overview')) return answeredOverview({ ...OVERVIEW, lessons: [] });
    if (path.startsWith('/booking/slots')) return GRID;
    throw new ApiError(404);
  });
  // Thursday 1 Oct 2026, 16:20 in Riyadh.
  jest.useFakeTimers({ now: new Date('2026-10-01T13:20:00Z'), advanceTimers: true });
});
afterEach(() => jest.useRealTimers());

test('⋯ then «عدّل الوقت» on the lesson that allows it opens the edit sheet', async () => {
  await renderWithQuery(<DayScheduleScreen />);
  await fireEvent.press(
    await screen.findByRole('button', { name: `${t.common.more} — يوسف أحمد` }),
  );
  const edit = await screen.findByRole('button', { name: `${t.editTime.action} — يوسف أحمد` });
  expect(screen.getAllByRole('button', { name: new RegExp(t.editTime.action) })).toHaveLength(1);
  await fireEvent.press(edit);
  expect(await screen.findByRole('header', { name: t.editTime.title })).toBeTruthy();
  // The edit sheet sits over the details sheet: its own close button is the last one.
  const closes = screen.getAllByRole('button', { name: t.common.close });
  const own = closes[closes.length - 1];
  if (!own) throw new Error('no close');
  await fireEvent.press(own);
  expect(screen.queryByRole('header', { name: t.editTime.title })).toBeNull();
});
