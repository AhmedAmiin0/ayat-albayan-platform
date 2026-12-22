import { fireEvent, screen, within } from '@testing-library/react-native';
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

const empty = answeredOverview({ ...OVERVIEW, lessons: [] });
const serve = () =>
  mockApi.onRead(async ({ path }) => {
    if (path === THIS_WEEK) return answeredOverview(OVERVIEW);
    if (path.startsWith('/lessons/overview')) return empty;
    throw new ApiError(404);
  });

beforeEach(() => {
  jest.clearAllMocks();
  serve();
  // Thursday 1 Oct 2026, 16:20 in Riyadh.
  jest.useFakeTimers({ now: new Date('2026-10-01T13:20:00Z'), advanceTimers: true });
});
afterEach(() => jest.useRealTimers());

test('filters live in «تصفية الجدول»: gender and program narrow the teachers', async () => {
  await renderWithQuery(<DayScheduleScreen />);
  await screen.findByRole('header', { name: 'أبرار' });
  expect(screen.queryByLabelText(t.teachers.gender)).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: t.mobile.filters.button }));
  const sheet = within(screen.getByTestId('schedule-filter-sheet'));
  expect(sheet.getByRole('header', { name: t.schedule.filters })).toBeTruthy();
  const gender = within(sheet.getByLabelText(t.teachers.gender));
  await fireEvent.press(gender.getByRole('radio', { name: t.teachers.genderLabel.male }));
  expect(screen.queryByRole('header', { name: 'أبرار' })).toBeNull();
  expect(screen.getByRole('header', { name: 'عمر' })).toBeTruthy();
  await fireEvent.press(
    within(sheet.getByLabelText(t.schedule.programFilter)).getByRole('radio', {
      name: t.enums.program.arabic,
    }),
  );
  expect(screen.getByText(t.booking.noTeachers)).toBeTruthy();
});

test('active filters: a count on the button and a ✕ chip each; «مسح التصفية» resets', async () => {
  await renderWithQuery(<DayScheduleScreen />);
  await screen.findByRole('header', { name: 'أبرار' });
  expect(screen.queryByTestId('filter-chips')).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: t.mobile.filters.button }));
  const sheet = within(screen.getByTestId('schedule-filter-sheet'));
  await fireEvent.press(sheet.getByRole('radio', { name: t.teachers.genderLabel.male }));
  await fireEvent.press(sheet.getByRole('radio', { name: t.enums.program.arabic }));
  const named = `${t.mobile.filters.button}، ${t.mobile.filters.active.two}`;
  expect(screen.getByRole('button', { name: named })).toBeTruthy();
  const male = t.teachers.genderLabel.male;
  await fireEvent.press(
    screen.getByRole('button', { name: t.mobile.filters.remove.replace('{name}', male) }),
  );
  expect(screen.queryByText(`${male} ✕`)).toBeNull();
  expect(screen.getByText(`${t.enums.program.arabic} ✕`)).toBeTruthy();
  await fireEvent.press(sheet.getByRole('button', { name: t.mobile.filters.clear }));
  expect(screen.queryByTestId('filter-chips')).toBeNull();
  expect(screen.getByRole('header', { name: 'أبرار' })).toBeTruthy();
});
