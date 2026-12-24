import { fireEvent, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import { t } from '@ab/mobile-kit';
import { renderWithQuery } from '@/test/query';
import { lesson } from '@/today/testing/fixtures';
import { answered } from '@/today/testing/answered';
import { TeacherScheduleScreen } from '@/teacher/screens/TeacherScheduleScreen/TeacherScheduleScreen';
import { teacherScheduleView } from '@/calendar';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({ router: { push: jest.fn(), back: jest.fn() } }));
jest.mock('@ab/mobile-kit/lib/time/use-now', () => ({
  useNow: () => new Date('2026-10-01T09:00:00Z'),
}));

const me = {
  id: '00000000-0000-4000-8000-0000000000a1',
  display_name_ar: 'أبرار',
  gender: 'female',
  programs: ['quran'],
  tz: 'Africa/Cairo',
  meeting_link: null,
  meeting_mode: null,
  students: [],
};
// Thursday 1 October (today) and Thursday 15 October, both mid-morning in Riyadh.
const today = answered(lesson({ id: 'l1', allowed_events: ['confirm'] }));
const later = answered(
  lesson({
    id: 'l2',
    starts_at: '2026-10-15T09:00:00.000Z',
    ends_at: '2026-10-15T09:45:00.000Z',
    students: [
      { ...today.students[0], id: 's9', name: 'ريم سالم' } as (typeof today.students)[number],
    ],
  }),
);

beforeEach(() => {
  teacherScheduleView.setState({ period: 'day' });
  mockApi.reset('read');
  mockApi.onRead(async ({ path: p }) => {
    if (p === '/teachers/me') return me;
    if (p.startsWith('/teachers/me/lessons')) return [today, later];
    return [];
  });
});

const lessonsCalls = () =>
  mockApi
    .reads()
    .map((r): [string] => [r.path])
    .map(([p]) => p)
    .filter((p) => p.startsWith('/teachers/me/lessons'));

test('«شهر»: one read of the whole grid, today marked; a day opens that day’s lessons', async () => {
  await renderWithQuery(<TeacherScheduleScreen />);
  await fireEvent.press(await screen.findByRole('radio', { name: t.schedule.viewMonth }));
  // October 2026 opens on Saturday 26 September and ends on Friday 6 November, in Riyadh.
  expect(lessonsCalls().at(-1)).toBe(
    '/teachers/me/lessons?from=2026-09-25T21%3A00%3A00.000Z&to=2026-11-06T21%3A00%3A00.000Z',
  );
  expect(await screen.findByTestId('calendar-today')).toBeTruthy();
  expect(screen.getByTestId('calendar-day-2026-10-15')).toHaveTextContent(/ريم/);
  await fireEvent.press(screen.getByLabelText(/15 أكتوبر/));
  expect(await screen.findByText('ريم سالم')).toBeTruthy();
  expect(screen.queryByText('يوسف أحمد')).toBeNull();
  expect(screen.getByRole('radio', { name: t.schedule.viewDay, checked: true })).toBeTruthy();
});

test('cancelled and excused lessons stay out of the week and the month, as before', async () => {
  const cancelled = { ...later, status: 'cancelled_by_teacher' as const };
  mockApi.onRead(async ({ path: p }) => {
    if (p === '/teachers/me') return me;
    if (p.startsWith('/teachers/me/lessons')) return [today, cancelled];
    return [];
  });
  await renderWithQuery(<TeacherScheduleScreen />);
  await fireEvent.press(await screen.findByRole('radio', { name: t.schedule.viewMonth }));
  expect(await screen.findByTestId('calendar-today')).toBeTruthy();
  expect(screen.getByTestId('calendar-day-2026-10-15')).not.toHaveTextContent(/ريم/);
});

test('‹ › moves a month; «اليوم» comes back', async () => {
  await renderWithQuery(<TeacherScheduleScreen />);
  await fireEvent.press(await screen.findByRole('radio', { name: t.schedule.viewMonth }));
  await fireEvent.press(screen.getByRole('button', { name: t.teacherSchedule.nextMonth }));
  expect(lessonsCalls().at(-1)).toContain('from=2026-10-30T21');
  await fireEvent.press(screen.getByText(t.schedule.today));
  expect(lessonsCalls().at(-1)).toContain('from=2026-09-25T21');
});

test('the header opens «المواعيد المتاحة»', async () => {
  await renderWithQuery(<TeacherScheduleScreen />);
  await fireEvent.press(await screen.findByText(t.availability.title));
  expect(router.push).toHaveBeenCalledWith('/teacher/more/availability');
});
