import { fireEvent, screen, waitFor, within } from '@testing-library/react-native';
import { ApiError, t } from '@ab/mobile-kit';
import { renderWithQuery } from '@/test/query';
import { DayScheduleScreen } from '@/calendar/screens/DayScheduleScreen/DayScheduleScreen';
import { answeredOverview, OVERVIEW, THIS_WEEK } from '@/calendar/overview/overview-fixtures';
import { adminScheduleView } from '@/calendar/views/view-stores';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({ router: { back: jest.fn(), push: jest.fn() } }));

const MONTH_PATH =
  '/lessons/month?from=2026-09-25T21%3A00%3A00.000Z&to=2026-11-06T21%3A00%3A00.000Z';
const teacher = (id: string, name: string) => ({
  id,
  display_name_ar: name,
  display_name_en: null,
  gender: 'female',
  programs: ['quran'],
});
const monthLesson = (id: string, teacherId: string, name: string) => ({
  id,
  starts_at: '2026-10-15T09:00:00.000Z',
  ends_at: '2026-10-15T09:30:00.000Z',
  status: 'confirmed',
  teacher_id: teacherId,
  trial: false,
  makeup: false,
  students: [{ id: `s-${id}`, name }],
});
const MONTH = {
  from: '2026-09-25T21:00:00.000Z',
  to: '2026-11-06T21:00:00.000Z',
  teachers: [teacher('ta', 'Teacher A'), teacher('tb', 'Teacher B')],
  lessons: [monthLesson('m1', 'ta', 'Student A'), monthLesson('m2', 'tb', 'Student B')],
};

const firstOf = <T,>(list: readonly T[]): T => {
  const [item] = list;
  if (item === undefined) throw new Error('no row');
  return item;
};

beforeEach(() => {
  jest.clearAllMocks();
  adminScheduleView.setState({ period: 'day', dayStyle: 'detailed' });
  mockApi.reset('read');
  mockApi.onRead(async ({ path }) => {
    if (path === THIS_WEEK) return answeredOverview(OVERVIEW);
    if (path === MONTH_PATH) return MONTH;
    throw new ApiError(404);
  });
  // Thursday 1 Oct 2026, 16:20 in Riyadh.
  jest.useFakeTimers({ now: new Date('2026-10-01T13:20:00Z'), advanceTimers: true });
});
afterEach(() => jest.useRealTimers());

test('the week: two lessons at one time are one block that lists them; a row opens the lesson', async () => {
  await renderWithQuery(<DayScheduleScreen />);
  await screen.findByRole('header', { name: 'أبرار' });
  await fireEvent.press(screen.getByRole('radio', { name: t.schedule.viewWeek }));
  await fireEvent.press(screen.getByRole('button', { name: /^2 حلقات، الخميس 1 أكتوبر/ }));
  const sheet = within(screen.getByTestId('calendar-group-sheet'));
  const row = t.lessons.sheet.openRow.replace('{names}', 'يوسف أحمد');
  expect(sheet.getAllByRole('button', { name: new RegExp(`^${row}`) })).toHaveLength(2);
  await fireEvent.press(firstOf(sheet.getAllByRole('button', { name: new RegExp(`^${row}`) })));
  expect(await screen.findByRole('header', { name: 'يوسف أحمد' })).toBeTruthy();
  expect(adminScheduleView.getState().period).toBe('week');
});

test('the month reads GET /lessons/month; the teacher filter in the sheet narrows it', async () => {
  await renderWithQuery(<DayScheduleScreen />);
  await screen.findByRole('header', { name: 'أبرار' });
  await fireEvent.press(screen.getByRole('radio', { name: t.schedule.viewMonth }));
  await waitFor(() => expect(mockApi.reads()).toContainEqual({ method: 'GET', path: MONTH_PATH }));
  const spoken = () => screen.getByTestId('calendar-day-2026-10-15').props.accessibilityLabel;
  await screen.findByTestId('calendar-day-2026-10-15');
  expect(spoken()).toMatch(/Student A مع Teacher A/);
  expect(spoken()).toMatch(/Student B مع Teacher B/);
  await fireEvent.press(screen.getByRole('button', { name: t.mobile.filters.button }));
  const filters = within(screen.getByTestId('schedule-filter-sheet'));
  const teachers = within(filters.getByLabelText(t.schedule.teacherFilter));
  await fireEvent.press(teachers.getByRole('radio', { name: 'Teacher B' }));
  expect(spoken()).not.toMatch(/Student A/);
  expect(spoken()).toMatch(/Student B/);
  expect(screen.getByText('Teacher B')).toBeTruthy();
});

test('the compact day: status pills with counts and one row per lesson in time order', async () => {
  await renderWithQuery(<DayScheduleScreen />);
  await screen.findByRole('header', { name: 'أبرار' });
  const detailed = `${t.schedule.dayStyleLabel}: ${t.schedule.viewDetailed}`;
  await fireEvent.press(screen.getByRole('button', { name: detailed }));
  expect(adminScheduleView.getState().dayStyle).toBe('compact');
  const board = within(screen.getByTestId('day-board'));
  const names = board.getAllByText(/^(جودى خالد|يوسف أحمد|جنى وليد)$/).map((n) => n.props.children);
  expect(names).toEqual(['جودى خالد', 'يوسف أحمد', 'يوسف أحمد', 'جنى وليد']);
  const all = screen.getByRole('tab', {
    name: new RegExp(`^${t.sales.academySchedule.status.all}`),
  });
  expect(all).toHaveTextContent(/4/);
  const row = t.lessons.sheet.openRow.replace('{names}', 'جودى خالد');
  await fireEvent.press(board.getByRole('button', { name: row }));
  expect(await screen.findByRole('header', { name: 'جودى خالد' })).toBeTruthy();
});
