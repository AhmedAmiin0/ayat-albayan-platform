import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { renderWithQuery } from '@/test/query';
import { lesson } from '@/today/testing/fixtures';
import { TeacherScheduleScreen } from '@/teacher/screens/TeacherScheduleScreen/TeacherScheduleScreen';
import { answered } from '@/today/testing/answered';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({ router: { push: jest.fn(), back: jest.fn() } }));
// An hour before the fixture lesson's 13:00Z start.
jest.mock('@ab/mobile-kit/lib/time/use-now', () => ({
  useNow: () => new Date('2026-10-01T12:00:00Z'),
}));

const w = t.teacherBoard;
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
const ahead = answered(lesson({ id: 'l1', status: 'confirmed' }));

beforeEach(() => {
  jest.clearAllMocks();
  jest.useFakeTimers({ now: new Date('2026-10-01T12:00:00Z'), advanceTimers: true });
  mockApi.onRead(async ({ path: p }) => {
    if (p === '/teachers/me') return me;
    if (p.startsWith('/teachers/me/lessons')) return [ahead];
    return [];
  });
});
afterEach(() => jest.useRealTimers());

const openSheet = async () =>
  fireEvent.press(
    await screen.findByRole('button', {
      name: t.lessons.sheet.openRow.replace('{names}', 'يوسف أحمد'),
    }),
  );

test('«تفاصيل الحلقة» of a lesson ahead: «سأحضر» posts confirm-attendance and says so', async () => {
  mockApi.onWrite(() => answered({ ...ahead, teacher_confirmed_at: '2026-10-01T12:00:00Z' }));
  await renderWithQuery(<TeacherScheduleScreen />);
  await openSheet();
  expect(screen.queryByRole('button', { name: t.today.confirm })).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: w.confirm }));
  await waitFor(() =>
    expect(mockApi.writes()).toContainEqual({
      method: 'POST',
      path: `/teachers/me/lessons/${ahead.id}/confirm-attendance`,
      body: undefined,
    }),
  );
  expect(await screen.findByText(w.confirmedOk)).toBeTruthy();
});

test('«إلغاء الحلقة» in the sheet: the reason form, then the teacher route', async () => {
  mockApi.onWrite(() => answered({ ...ahead, status: 'cancelled_by_teacher' }));
  await renderWithQuery(<TeacherScheduleScreen />);
  await openSheet();
  await fireEvent.press(screen.getByRole('button', { name: w.cancel }));
  await fireEvent.changeText(screen.getByLabelText(new RegExp(w.reason)), 'سفر');
  await fireEvent.press(screen.getByRole('button', { name: w.cancelSubmit }));
  await waitFor(() =>
    expect(mockApi.writes()).toContainEqual({
      method: 'POST',
      path: `/teachers/me/lessons/${ahead.id}/cancel`,
      body: {
        reason: 'سفر',
      },
    }),
  );
  expect(await screen.findByText(w.cancelledOk)).toBeTruthy();
});
