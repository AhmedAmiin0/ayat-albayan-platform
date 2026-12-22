import { fireEvent, screen } from '@testing-library/react-native';
import { ApiError, t } from '@ab/mobile-kit';
import { fakeNow } from '@/test/fake-now';
import { renderWithQuery } from '@/test/query';
import { pending } from '@/today/testing/fixtures';
import { answered } from '@/today/testing/answered';
import { TeacherCalendarScreen } from '@/calendar/screens/TeacherCalendarScreen/TeacherCalendarScreen';
import { mockCall } from '@ab/testing/mock-call';

jest.setTimeout(120_000);

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({
  router: { back: jest.fn(), push: jest.fn() },
  useLocalSearchParams: () => ({ id: 't1' }),
}));

beforeEach(() => {
  mockApi.reset('read');
  mockApi.onRead(async ({ path }) => {
    if (path === '/teachers/t1')
      return {
        id: 't1',
        display_name_ar: 'أبرار',
        phone_e164: null,
        status: 'active',
        tz: 'Africa/Cairo',
      };
    if (path === '/teachers/t1/availability') return [];
    if (path.startsWith('/lessons')) return [answered({ ...pending, time_edit_mode: 'move' })];
    throw new ApiError(404);
  });
  fakeNow(new Date('2026-10-01T13:20:00Z'));
});
afterEach(() => jest.useRealTimers());

test('admin on a teacher’s calendar: a tap opens the details with «عدّل الوقت» and «غيّر الميعاد»', async () => {
  await renderWithQuery(<TeacherCalendarScreen />);
  await fireEvent.press(
    await screen.findByRole('button', {
      name: t.lessons.sheet.openRow.replace('{names}', 'يوسف أحمد'),
    }),
  );
  expect(screen.getByText(t.lessons.sheet.about)).toBeTruthy();
  // Only the sheet holds them: the row keeps its lead and ⋯.
  expect(
    screen.getAllByRole('button', { name: `${t.lessons.rescheduleSubmit} — يوسف أحمد` }),
  ).toHaveLength(1);
  expect(screen.getAllByRole('button', { name: new RegExp(`^${t.editTime.action}`) })).toHaveLength(
    1,
  );
});
