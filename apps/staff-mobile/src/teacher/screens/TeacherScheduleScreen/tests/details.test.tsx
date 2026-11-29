import { fireEvent, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import { t } from '@ab/mobile-kit';
import { renderWithQuery } from '@/test/query';
import { lesson, yusuf } from '@/today/testing/fixtures';
import { answered } from '@/today/testing/answered';
import { TeacherScheduleScreen } from '@/teacher/screens/TeacherScheduleScreen/TeacherScheduleScreen';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({ router: { push: jest.fn(), back: jest.fn() } }));
jest.mock('@ab/mobile-kit/lib/time/use-now', () => ({
  useNow: () => new Date('2026-10-01T14:00:00Z'),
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
// What the API answers a teacher: no reschedule or admin cancel; the lesson started an hour ago.
const mine = answered(
  lesson({
    id: 'l1',
    status: 'confirmed',
    allowed_events: ['complete', 'mark_no_show'],
    students: [{ ...yusuf, report: null }],
  }),
);

beforeEach(() => {
  jest.clearAllMocks();
  jest.useFakeTimers({ now: new Date('2026-10-01T14:00:00Z'), advanceTimers: true });
  mockApi.onRead(async ({ path: p }) => {
    if (p === '/teachers/me') return me;
    if (p.startsWith('/teachers/me/lessons')) return [mine];
    return [];
  });
});
afterEach(() => jest.useRealTimers());

test('a tap opens my lesson: no confirm, cancel, move or time edit; «ادخل الحلقة» and my report', async () => {
  await renderWithQuery(<TeacherScheduleScreen />);
  await fireEvent.press(
    await screen.findByRole('button', {
      name: t.lessons.sheet.openRow.replace('{names}', 'يوسف أحمد'),
    }),
  );
  expect(screen.getByRole('header', { name: 'يوسف أحمد' })).toBeTruthy();
  for (const label of [
    t.today.confirm,
    t.today.cancel,
    t.lessons.rescheduleSubmit,
    t.editTime.action,
  ]) {
    expect(screen.queryByRole('button', { name: new RegExp(`^${label}`) })).toBeNull();
  }
  // The row's and the sheet's.
  expect(screen.getAllByRole('button', { name: t.classroom.enter })).toHaveLength(2);
  expect(screen.getByText(t.lessons.sheet.report.none)).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: t.reports.open }));
  expect(router.push).toHaveBeenCalledWith(`/teacher/reports/${mine.id}`, { withAnchor: true });
});
