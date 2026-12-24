import { fireEvent, screen, waitFor, within } from '@testing-library/react-native';
import { uuidFor } from '@/today/testing/answered';
import { router } from 'expo-router';
import { StyleSheet } from 'react-native';
import { ApiError, t, ltr } from '@ab/mobile-kit';
import { renderWithQuery } from '@/test/query';
import { DayScheduleScreen } from '@/calendar/screens/DayScheduleScreen/DayScheduleScreen';
import {
  answeredOverview,
  OVERVIEW,
  overviewPath,
  THIS_WEEK,
} from '@/calendar/overview/overview-fixtures';
import { adminScheduleView } from '@/calendar/views/view-stores';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({ router: { back: jest.fn(), push: jest.fn() } }));

const NEXT_WEEK = overviewPath('2026-10-02T21:00:00.000Z', '2026-10-09T21:00:00.000Z');
const empty = answeredOverview({ ...OVERVIEW, lessons: [] });
const serve = () =>
  mockApi.onRead(async ({ path }) => {
    if (path === THIS_WEEK) return answeredOverview(OVERVIEW);
    if (path.startsWith('/lessons/overview')) return empty;
    throw new ApiError(404);
  });

beforeEach(() => {
  jest.clearAllMocks();
  adminScheduleView.setState({ period: 'day', dayStyle: 'detailed' });
  serve();
  // Thursday 1 Oct 2026, 16:20 in Riyadh.
  jest.useFakeTimers({ now: new Date('2026-10-01T13:20:00Z'), advanceTimers: true });
});
afterEach(() => jest.useRealTimers());

test('«الجدول» today: every teacher, the free one too, with load, windows, gaps and time off', async () => {
  const { container } = await renderWithQuery(<DayScheduleScreen />);
  expect(screen.getByRole('header', { name: t.schedule.nav })).toBeTruthy();
  expect(await screen.findByRole('header', { name: 'أبرار' })).toBeTruthy();
  expect(mockApi.reads()).toContainEqual({ method: 'GET', path: THIS_WEEK });
  expect(screen.queryByRole('button', { name: t.common.back })).toBeNull();
  const names = screen.getAllByRole('header').map((h) => h.props.children);
  expect(names.filter((n) => ['أبرار', 'سارة', 'عمر'].includes(n))).toEqual([
    'أبرار',
    'سارة',
    'عمر',
  ]);
  // A gap in the past is not offered.
  const rows = screen.getAllByText(/^(جودى خالد|يوسف أحمد|جنى وليد)$/).map((n) => n.props.children);
  expect(rows).toEqual(['جودى خالد', 'يوسف أحمد', 'جنى وليد']);
  expect(screen.queryByText(new RegExp(`متاح ${ltr('10:45 – 16:00')}`))).toBeNull();
  // The meta and the windows share one truncated line under the name.
  const [meta] = screen.getAllByTestId('teacher-meta');
  expect(meta?.props.numberOfLines).toBe(1);
  expect(meta).toHaveTextContent(
    new RegExp(
      `${t.booking.teacherLoad.replace('{n}', '3').replace('{max}', '10')}.* · متاح ${ltr('10:00 – 18:00')} بتوقيت الرياض$`,
    ),
  );
  expect(screen.getByText(/^إجازة · .* · سفر$/)).toBeTruthy();
  expect(screen.getAllByText(t.schedule.noLessons)).toHaveLength(2);
  expect(screen.getByText(new RegExp(`متاح ${ltr('20:00 – 24:00')}$`))).toBeTruthy();
  // The day pills: Thursday holds 3 lessons.
  expect(screen.getByRole('tab', { name: 'الخميس 1 أكتوبر 3', selected: true })).toBeTruthy();

  await fireEvent.press(screen.getByRole('header', { name: 'سارة' }));
  expect(router.push).toHaveBeenCalledWith(`/more/teachers/${uuidFor('t2')}`, { withAnchor: true });
  // Each teacher's name stays on top while their day scrolls (Android's default is off).
  const [list] = container.queryAll((n) => Array.isArray(n.props.stickyHeaderIndices));
  expect(list?.props.stickyHeaderIndices).toHaveLength(3);
});

test('«يوم / أسبوع / شهر» sits on the ‹ date › row', async () => {
  await renderWithQuery(<DayScheduleScreen />);
  await screen.findByRole('header', { name: 'أبرار' });
  const row = within(screen.getByTestId('schedule-period'));
  expect(row.getByRole('radio', { name: t.schedule.viewDay, checked: true })).toBeTruthy();
  expect(row.getByRole('radio', { name: t.schedule.viewMonth })).toBeTruthy();
  expect(row.getByRole('button', { name: t.calendar.prevDay })).toBeTruthy();
});

test('the period pills take their own width, so the date beside them keeps the rest', async () => {
  await renderWithQuery(<DayScheduleScreen />);
  await screen.findByRole('header', { name: 'أبرار' });
  const row = within(screen.getByTestId('schedule-period'));
  const pills = row.getByLabelText(t.schedule.periodLabel);
  // A growing strip in an unsized row child takes the whole row on Android (the date gets 0 dp).
  expect(StyleSheet.flatten(pills.props.contentContainerStyle).flexGrow).toBeUndefined();
  expect(row.getByRole('header')).toHaveStyle({ flex: 1, minWidth: 0 });
});

test('the week calendar; ‹ › moves a week, «اليوم» comes back, a day head opens the day', async () => {
  await renderWithQuery(<DayScheduleScreen />);
  await screen.findByRole('header', { name: 'أبرار' });
  await fireEvent.press(screen.getByRole('radio', { name: t.schedule.viewWeek }));
  expect(screen.getByRole('header', { name: '26\u200f/9 – 2\u200f/10' })).toBeTruthy();
  expect(screen.getByTestId('week-calendar')).toBeTruthy();
  expect(screen.queryByRole('tab', { name: /الخميس 1 أكتوبر/ })).toBeNull();

  await fireEvent.press(screen.getByRole('button', { name: t.schedule.nextWeek }));
  await waitFor(() => expect(mockApi.reads()).toContainEqual({ method: 'GET', path: NEXT_WEEK }));
  expect(await screen.findByRole('header', { name: '3\u200f/10 – 9\u200f/10' })).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: t.schedule.today }));
  await fireEvent.press(await screen.findByTestId('calendar-head-2026-09-26'));
  expect(screen.getByRole('radio', { name: t.schedule.viewDay, checked: true })).toBeTruthy();
  expect(screen.getByRole('header', { name: 'السبت 26\u200f/9' })).toBeTruthy();
});

test('‹ › moves a day; pushed from «المزيد» it has «رجوع»', async () => {
  await renderWithQuery(<DayScheduleScreen back />);
  await screen.findByRole('header', { name: 'أبرار' });
  await fireEvent.press(screen.getByRole('button', { name: t.calendar.prevDay }));
  expect(screen.getByRole('header', { name: 'الأربعاء 30\u200f/9' })).toBeTruthy();
  expect(screen.getAllByText(t.schedule.noLessons)).toHaveLength(3);
  await fireEvent.press(screen.getByRole('button', { name: t.common.back }));
  expect(router.back).toHaveBeenCalled();
});

test('failed with nothing saved: error and retry', async () => {
  mockApi.onRead(() => Promise.reject(new ApiError(500)));
  await renderWithQuery(<DayScheduleScreen />);
  const retry = await screen.findByRole('button', { name: t.mobile.retry });
  serve();
  await fireEvent.press(retry);
  expect(await screen.findByRole('header', { name: 'أبرار' })).toBeTruthy();
});
