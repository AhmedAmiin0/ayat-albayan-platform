import '@/test/warm-rn';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { weeklyAsked } from '@/booking/testing/course-days';
import { ApiError, t } from '@ab/mobile-kit';
import { fakeNow } from '@/test/fake-now';
import { renderWithQuery } from '@/test/query';
import { isDisabled, press, pressEnabled, salesClient } from '@/sales-course/testing/course-test-utils';
import { CourseScreen } from '@/sales-course/screens/CourseScreen';
import { courseView } from '@/sales-course/testing/fixtures';
import { changeApi, changeSundayToMonday, dayRow, NOW, runningCourse } from './change-test-setup';
import { byPath, bySend, mockCall } from '@ab/testing/mock-call';

const mockApiFetch = jest.fn();
const mockApiSend = jest.fn();
const mockApi = mockCall();
mockApi.onRead(byPath((mockPath: string) => mockApiFetch(mockPath)));
mockApi.onWrite(bySend((...mockArgs: unknown[]) => mockApiSend(...mockArgs)));
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({
  router: { back: jest.fn(), canGoBack: () => true, replace: jest.fn(), push: jest.fn() },
  useLocalSearchParams: () => ({ studentId: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc' }),
}));

const CHANGE = '/sales/booking/course/change';

beforeEach(() => {
  jest.clearAllMocks();
  fakeNow(NOW);
  mockApiFetch.mockImplementation(changeApi().fetch);
});
afterEach(() => jest.useRealTimers());

async function toReview() {
  await renderWithQuery(<CourseScreen />, salesClient());
  await press('button', t.booking.courseChange.changeDays);
  await changeSundayToMonday();
}

const readFrom = () =>
  weeklyAsked(mockApiFetch.mock.calls.map((c: unknown[]) => String(c[0]))).get('from');
const checkBody = () =>
  mockApiSend.mock.calls.find((c: unknown[]) => c[1] === `${CHANGE}/check`)?.[2];
const shown = (weekday: number, time: string) => screen.findAllByText(dayRow(weekday, time));

test.each(['no_change', 'starts_at_mismatch', 'starts_before_course', 'course_changed'])(
  'the check refused with %s: its own line, no retry, no save',
  async (code) => {
    mockApiSend.mockRejectedValue(new ApiError(code === 'course_changed' ? 409 : 400, { code, message: 'x' }));
    await toReview();
    const errors: Record<string, string> = t.booking.error;
    expect(await screen.findByText(errors[code] ?? '')).toBeTruthy();
    expect(screen.queryByText(t.mobile.retry)).toBeNull();
    expect(isDisabled(t.booking.courseChange.submit)).toBe(true);
  },
);

test('the save refused with course_changed: its own line, nothing done', async () => {
  mockApiSend.mockImplementation(async (_m: string, path: string) => {
    if (path === `${CHANGE}/check`) return { conflicts: [], remaining: 5, endsOn: '2026-10-29' };
    throw new ApiError(409, { code: 'course_changed', message: 'x' });
  });
  await toReview();
  await waitFor(() => expect(isDisabled(t.booking.courseChange.submit)).toBe(false));
  await press('button', t.booking.courseChange.submit);
  expect(await screen.findByText(t.booking.error.course_changed)).toBeTruthy();
  expect(screen.queryByText(t.booking.courseChange.done)).toBeNull();
});

test('a course booked ahead (a renewal) is prefilled from its own first week and read from it', async () => {
  const ahead = { ...runningCourse, startsOn: '2026-10-11', opensOn: '2026-10-11', endsOn: '2026-11-05', running: false };
  mockApiFetch.mockImplementation(changeApi(courseView({ blocked: 'course_exists', current: ahead })).fetch);
  mockApiSend.mockResolvedValue({ conflicts: [], remaining: 8, endsOn: '2026-11-05' });
  await renderWithQuery(<CourseScreen />, salesClient());
  expect(await screen.findByText(t.booking.courseChange.upcoming)).toBeTruthy();
  await press('button', t.booking.courseChange.changeDays);
  expect(await shown(0, '17:00')).not.toHaveLength(0); // Sunday 11 Oct 17:00
  expect(await shown(4, '18:00')).not.toHaveLength(0); // Thursday 15 Oct 18:00
  await waitFor(() => expect(readFrom()).toBe('2026-10-11'));
  await changeSundayToMonday(); // Sunday 11 Oct → Monday 12 Oct 19:00
  await waitFor(() => expect(checkBody()).toBeDefined());
  expect((checkBody() as { startsOn: string }).startsOn >= ahead.startsOn).toBe(true);
});

test('a course booked ahead may start today: the first day from today, with no last day', async () => {
  const ahead = { ...runningCourse, startsOn: '2026-10-11', opensOn: '2026-10-11', running: false };
  mockApiFetch.mockImplementation(changeApi(courseView({ blocked: 'course_exists', current: ahead })).fetch);
  await renderWithQuery(<CourseScreen />, salesClient());
  await press('button', t.booking.courseChange.changeDays);
  await fireEvent.press(await screen.findByTestId('course-start-date'));
  const picker = screen.getByTestId('native-date-time-picker');
  const dialog = picker.props as { minimumDate: Date; maximumDate?: Date };
  expect(dialog.minimumDate.getDate()).toBe(1); // Thursday 1 Oct, today in Riyadh
  expect(dialog.maximumDate).toBeUndefined();
});

test('booked ahead with a pending change: picks from the new set\'s start, checked, unchanged = no_change', async () => {
  // A renewal from Sun 11 Oct on Sun+Thu, Sunday swapped for Monday 19:00 from Mon 12 Oct before it starts: Sun 11 stays.
  const days = [{ weekday: 1, startTimeLocal: '19:00' }, { weekday: 4, startTimeLocal: '18:00' }];
  const ahead = { ...runningCourse, days, startsOn: '2026-10-12', opensOn: '2026-10-11', endsOn: '2026-11-05', running: false };
  mockApiFetch.mockImplementation(changeApi(courseView({ blocked: 'course_exists', current: ahead })).fetch);
  mockApiSend.mockRejectedValue(new ApiError(400, { code: 'no_change', message: 'x' }));
  await renderWithQuery(<CourseScreen />, salesClient());
  await press('button', t.booking.courseChange.changeDays);
  expect(await shown(1, '19:00')).not.toHaveLength(0); // Monday 12 Oct
  expect(await shown(4, '18:00')).not.toHaveLength(0); // Thursday 15 Oct; the old Sunday 11 Oct: web only
  expect(screen.getByRole('checkbox', { name: t.enums.weekday['0'] })).not.toBeChecked();
  await waitFor(() => expect(readFrom()).toBe('2026-10-12'));
  await pressEnabled(t.booking.next);
  expect(await screen.findByText(t.booking.error.no_change)).toBeTruthy();
  expect(checkBody()).toMatchObject({ startsOn: '2026-10-12', byday: [1, 4], startTimeLocal: '19:00' });
});

test('a pending change (its new days start later, the old ones still run): running, picks from the new set, checked', async () => {
  const pending = { ...runningCourse, startsOn: '2026-10-11', running: true };
  mockApiFetch.mockImplementation(changeApi(courseView({ blocked: 'course_exists', current: pending })).fetch);
  mockApiSend.mockRejectedValue(new ApiError(400, { code: 'no_change', message: 'x' }));
  await renderWithQuery(<CourseScreen />, salesClient());
  expect(await screen.findByText(t.booking.courseChange.running)).toBeTruthy();
  await press('button', t.booking.courseChange.changeDays);
  expect(await shown(0, '17:00')).not.toHaveLength(0); // Sunday 11 Oct
  expect(await shown(4, '18:00')).not.toHaveLength(0); // Thursday 15 Oct
  await waitFor(() => expect(readFrom()).toBe('2026-10-11')); // not today
  await pressEnabled(t.booking.next);
  expect(await screen.findByText(t.booking.error.no_change)).toBeTruthy();
  // Sunday 11 Oct 17:00 first, not today 18:00 (an old-rule lesson).
  expect(checkBody()).toMatchObject({ startsOn: '2026-10-11', startsAt: '2026-10-11T14:00:00.000Z' });
});
