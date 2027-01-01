import { fireEvent, screen } from '@testing-library/react-native';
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

const TEACHER = '00000000-0000-4000-8000-0000000000a1';
const me = {
  id: TEACHER,
  display_name_ar: 'أبرار',
  gender: 'female',
  programs: ['quran'],
  tz: 'Africa/Cairo',
  meeting_link: null,
  meeting_mode: null,
  students: [],
};
// What the API answers a teacher: no `reschedule` or admin cancel among her lesson's events.
const mine = answered(lesson({ id: 'l1', allowed_events: ['confirm'] }));

beforeEach(() => {
  teacherScheduleView.setState({ period: 'day' });
  mockApi.reset('read');
  mockApi.onRead(async ({ path: p }) => {
    if (p === '/teachers/me') return me;
    if (p.startsWith('/teachers/me/lessons')) return [mine];
    return [{ id: 'a1', weekday: 4, start_time: '16:00', end_time: '20:00', tz: 'Africa/Cairo' }];
  });
});

// The block is named with the students, the teacher, the day, the time and the status.
const block = new RegExp(
  `^${t.scheduleViews.blockLabel
    .replace('{students}', 'يوسف أحمد')
    .replace('{teacher}', 'أبرار')
    .replace('{day}', 'الخميس 1 أكتوبر')
    .replace('{time}', '16:00')
    .replace('{status}', '')}`,
);

test('my day opens first; my week from /teachers/me/lessons, my availability, no «غيّر الموعد»', async () => {
  await renderWithQuery(<TeacherScheduleScreen />);
  expect(await screen.findByText('يوسف أحمد')).toBeTruthy();
  await fireEvent.press(screen.getByRole('radio', { name: t.schedule.viewWeek }));
  expect(mockApi.reads()).toContainEqual({
    method: 'GET',
    path: '/teachers/me/lessons?from=2026-09-25T21%3A00%3A00.000Z&to=2026-10-02T21%3A00%3A00.000Z',
  });
  expect(mockApi.reads()).toContainEqual({
    method: 'GET',
    path: `/teachers/${TEACHER}/availability`,
  });
  expect(
    mockApi
      .reads()
      .map((r): [string] => [r.path])
      .some(([p]) => p.startsWith('/lessons')),
  ).toBe(false);
  expect(screen.getByRole('header', { name: t.teacherNav.calendar })).toBeTruthy();
  await fireEvent.press(await screen.findByRole('button', { name: block }));
  expect(screen.getByRole('header', { name: 'يوسف أحمد' })).toBeTruthy();
  expect(screen.queryByText(t.lessons.rescheduleSubmit)).toBeNull();
});

test('‹ › moves a week: the next week is asked for, and an empty week says so', async () => {
  await renderWithQuery(<TeacherScheduleScreen />);
  await screen.findByText('يوسف أحمد');
  await fireEvent.press(screen.getByRole('radio', { name: t.schedule.viewWeek }));
  await fireEvent.press(screen.getByRole('button', { name: t.schedule.nextWeek }));
  expect(await screen.findByText(t.teacherDash.noLessonsWeek)).toBeTruthy();
  expect(mockApi.reads()).toContainEqual({
    method: 'GET',
    path: '/teachers/me/lessons?from=2026-10-02T21%3A00%3A00.000Z&to=2026-10-09T21%3A00%3A00.000Z',
  });
});

test('an empty day still shows her availability, beside «no lessons»', async () => {
  mockApi.onRead(async ({ path: p }) => {
    if (p === '/teachers/me') return me;
    if (p.startsWith('/teachers/me/lessons')) return [];
    return [{ id: 'a1', weekday: 4, start_time: '16:00', end_time: '20:00', tz: 'Africa/Cairo' }];
  });
  await renderWithQuery(<TeacherScheduleScreen />);
  const line = await screen.findByText(/16:00/);
  expect(line).toHaveTextContent(new RegExp(t.teacherSchedule.noLessonsDay));
});
