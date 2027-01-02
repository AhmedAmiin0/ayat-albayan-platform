import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { booked, maryam, SUN_17 } from '@/booking/testing/fixtures';
import { ApiError, t, pathKey } from '@ab/mobile-kit';
import { localDay } from '@/core/lib/money/format';
import { renderWithQuery } from '@/test/query';
import {
  fakeCourseApi,
  isDisabled,
  press,
  walkToReview,
  salesClient,
} from '@/sales-course/testing/course-test-utils';
import { CourseScreen } from '@/sales-course/screens/CourseScreen/CourseScreen';
import { courseView, STUDENT_ID, SUB_ID } from '@/sales-course/testing/fixtures';
import { fakeNow } from '@/test/fake-now';
import { byPath, mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
const mockParams: { current: Record<string, string> } = { current: {} };
jest.mock('expo-router', () => ({
  router: { back: jest.fn(), canGoBack: () => true, replace: jest.fn(), push: jest.fn() },
  useLocalSearchParams: () => mockParams.current,
}));

const reads = (prefix: string) =>
  mockApi
    .reads()
    .map((r): [string] => [r.path])
    .map((c: unknown[]) => String(c[0]))
    .filter((p) => p.startsWith(prefix));

// The picked lessons (from Sunday 4 Oct 2026) lie ahead: «now» is Friday 2 Oct.
beforeEach(() => {
  fakeNow(new Date('2026-10-02T06:00:00Z'));
  jest.clearAllMocks();
  mockApi.clear();
  mockParams.current = { studentId: STUDENT_ID };
});
afterEach(() => jest.useRealTimers());

test('after «احجز» the refetched course (now hers: course_exists) keeps the booked panel', async () => {
  const api = fakeCourseApi();
  mockApi.onRead(byPath(api.fetch));
  mockApi.onWrite(async ({ method: _m, path }) => {
    if (path === '/sales/booking/check') return { conflicts: [] };
    api.api.view = courseView({ blocked: 'course_exists' });
    return booked(SUN_17);
  });
  await renderWithQuery(<CourseScreen />, salesClient());
  await walkToReview();
  await waitFor(() => expect(isDisabled(t.booking.submit)).toBe(false));
  await press('button', t.booking.submit);
  expect(await screen.findByText(t.booking.booked)).toBeTruthy();
  await waitFor(() => expect(reads('/sales/booking/course')).toHaveLength(2));
  expect(screen.getByText(t.booking.booked)).toBeTruthy();
  expect(screen.queryByText(t.booking.courseBlocked.course_exists)).toBeNull();
});

test('a subscription that starts ahead: its first day in the header and the slots from then', async () => {
  const sub = {
    id: SUB_ID,
    package: '8' as const,
    duration: 45 as const,
    lessons_total: 8,
    starts_on: '2099-01-04',
  };
  mockApi.onRead(byPath(fakeCourseApi(courseView({ subscription: sub })).fetch));
  await renderWithQuery(<CourseScreen />, salesClient());
  expect(
    await screen.findByText(t.booking.subscriptionStarts.replace('{date}', localDay('2099-01-04'))),
  ).toBeTruthy();
  await fireEvent.press(await screen.findByText(maryam.display_name_ar));
  await screen.findByText(t.courseDays.title);
  await waitFor(() => expect(reads('/sales/booking/weekly-slots')[0]).toContain('from=2099-01-04'));
});

test('a stale cached bookable view does not latch: the fresh course_exists shows the blocked line', async () => {
  const client = salesClient();
  client.setQueryData(
    [...pathKey('/sales/booking/course'), { studentId: STUDENT_ID }],
    courseView(),
  );
  mockApi.onRead(byPath(fakeCourseApi(courseView({ blocked: 'course_exists' })).fetch));
  await renderWithQuery(<CourseScreen />, client);
  expect(await screen.findByText(t.booking.courseBlocked.course_exists)).toBeTruthy();
});

test.each([
  [403, 'not_your_student'],
  [404, 'student_not_found'],
] as const)(
  'a refused course read (%i %s): its line, no retry, and still the transfer',
  async (status, code) => {
    mockParams.current = { studentId: STUDENT_ID, phone: '+966501112223', subscriptionId: 'sub-1' };
    mockApi.onRead(() => Promise.reject(new ApiError(status, { code, message: 'x' })));
    await renderWithQuery(<CourseScreen />, salesClient());
    expect(await screen.findByText(t.booking.error[code])).toBeTruthy();
    expect(screen.queryByRole('button', { name: t.mobile.retry })).toBeNull();
    expect(screen.getByRole('button', { name: t.salesMoney.stepTransfer })).toBeTruthy();
  },
);

test('a read that failed without a code says the common line, with a retry', async () => {
  mockApi.onRead(() => Promise.reject(new ApiError(500, { code: 'internal', message: 'x' })));
  await renderWithQuery(<CourseScreen />, salesClient());
  expect(await screen.findByText(t.common.error)).toBeTruthy();
  expect(screen.getByRole('button', { name: t.mobile.retry })).toBeTruthy();
  expect(screen.queryByRole('button', { name: t.salesMoney.stepTransfer })).toBeNull();
});

test('a package of 40 minutes: the screen says why, and no lesson of another length is offered', async () => {
  const sub = {
    id: SUB_ID,
    package: '8',
    duration: 40,
    lessons_total: 8,
    starts_on: '2026-10-04',
  } as const;
  mockApi.onRead(byPath(fakeCourseApi(courseView({ subscription: sub })).fetch));
  await renderWithQuery(<CourseScreen />, salesClient());
  expect(await screen.findByText(t.booking.courseLengthUnknown)).toBeTruthy();
  expect(reads('/availability')).toEqual([]);
  expect(screen.queryByRole('button', { name: t.booking.next })).toBeNull();
});
