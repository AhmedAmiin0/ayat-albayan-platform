import { counted } from '@ab/core';
import { screen, waitFor } from '@testing-library/react-native';
import { weeklyAsked } from '@/booking/testing/course-days';
import { booked } from '@/booking/testing/fixtures';
import { ApiError, t } from '@ab/mobile-kit';
import { fakeNow } from '@/test/fake-now';
import { renderWithQuery } from '@/test/query';
import {
  fakeCourseApi,
  isDisabled,
  press,
  pressEnabled,
  walkToReview,
} from '@/sales-course/testing/course-test-utils';
import { CourseScreen } from '@/sales-course/screens/CourseScreen';
import { bookedCourse, courseView, SUB_ID } from '@/sales-course/testing/fixtures';
import { byPath, mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({
  router: { back: jest.fn(), canGoBack: () => true, replace: jest.fn(), push: jest.fn() },
  useLocalSearchParams: () => ({ studentId: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc' }),
}));

// Friday 2 Oct 2026 09:00 Riyadh is 08:00 in Cairo, before the teacher's 10:00–22:00.
const FRI_9 = '2026-10-02T06:00:00.000Z';
const hours = { kind: 'outside_availability', startsAt: FRI_9, endsAt: '2026-10-02T06:45:00.000Z' };
const sent = (path: string) => mockApi.writes().filter((r) => r.path === path);
const serve = (patch: Parameters<typeof courseView>[0]) =>
  mockApi.onRead(byPath(fakeCourseApi(courseView(patch), '/booking').fetch));
const sub = (over: object = {}) => ({
  ...{ id: SUB_ID, package: '8' as const, duration: 45 as const, lessons_total: 8 },
  ...{ starts_on: '2026-10-01', ...over },
});
const weekend = bookedCourse({
  ...{ endsOn: '2026-09-26', startsOn: '2026-08-28', running: false },
  days: [
    { weekday: 5, startTimeLocal: '09:00' },
    { weekday: 6, startTimeLocal: '09:00' },
  ],
});

beforeEach(() => {
  jest.clearAllMocks();
  mockApi.clear();
  fakeNow(new Date('2026-10-01T00:00:00Z')); // Thursday 1 Oct, 03:00 Riyadh
  mockApi.onWrite(async ({ path, body }) => {
    if (path !== '/booking/check') return booked(FRI_9);
    return { conflicts: Reflect.get(Object(body), 'outsideHours') === true ? [] : [hours] };
  });
});
afterEach(() => jest.useRealTimers());

test('the same days, now outside the teacher’s hours: confirmed, they are booked as before', async () => {
  serve({ subscription: sub(), previous: weekend });
  await renderWithQuery(<CourseScreen />);
  await pressEnabled(t.booking.courseChange.continueSameDays);
  expect(await screen.findByText(t.booking.outsideHours)).toBeTruthy();
  expect(screen.getByRole('button', { name: t.booking.changeSlot })).toBeTruthy();
  expect(isDisabled(t.booking.submit)).toBe(true);
  await press('button', t.booking.bookOutsideHours);
  expect(await screen.findByText(t.booking.seriesFree)).toBeTruthy();
  await pressEnabled(t.booking.submit);
  expect(await screen.findByText(t.booking.booked)).toBeTruthy();
  expect(sent('/booking')[0]?.body).toMatchObject({
    ...{ outsideHours: true, subscriptionId: SUB_ID, byday: [5, 6] },
    ...{ startTimeLocal: '09:00', startsOn: '2026-10-02' },
  });
});

test('the same days outside the hours: «اختر موعدًا آخر» opens the days, never a dead end', async () => {
  serve({ subscription: sub(), previous: weekend });
  await renderWithQuery(<CourseScreen />);
  await pressEnabled(t.booking.courseChange.continueSameDays);
  await press('button', t.booking.changeSlot);
  expect(await screen.findByText(t.courseDays.title)).toBeTruthy();
  expect(sent('/booking')).toHaveLength(0);
});

test('a package that starts tomorrow: the days open on its first day', async () => {
  mockApi.onWrite(async ({ path }) =>
    path === '/booking/check' ? { conflicts: [] } : booked(FRI_9),
  );
  serve({ subscription: sub({ starts_on: '2026-10-02' }) });
  await renderWithQuery(<CourseScreen />);
  await walkToReview();
  expect(weeklyAsked(mockApi.reads().map((r) => r.path)).get('from')).toBe('2026-10-02');
  expect(sent('/booking/check')[0]?.body).toMatchObject({ startsOn: '2026-10-04' });
});

test('a renewal while the old course runs: the new one starts after its last day', async () => {
  mockApi.onWrite(async ({ path }) =>
    path === '/booking/check' ? { conflicts: [] } : booked(FRI_9),
  );
  serve({ subscription: sub(), previous: bookedCourse({ endsOn: '2026-10-10' }) });
  await renderWithQuery(<CourseScreen />);
  await pressEnabled(t.booking.courseChange.continueSameDays);
  await pressEnabled(t.booking.submit);
  expect(sent('/booking')[0]?.body).toMatchObject({
    startsOn: '2026-10-11',
    subscriptionId: SUB_ID,
  });
});

test('one lesson left: a one-lesson course; none left any more: the server’s line', async () => {
  mockApi.onWrite(async ({ path }) => {
    if (path === '/booking/check') return { conflicts: [] };
    throw new ApiError(409, { code: 'course_finished', message: 'x' });
  });
  serve({ subscription: sub({ lessons_total: 8, lessons_used_before: 7 }) });
  await renderWithQuery(<CourseScreen />);
  await walkToReview();
  expect(
    screen.getByText(new RegExp(counted(t.booking.courseEnds, 1).split('{date}')[0] ?? '')),
  ).toBeTruthy();
  await waitFor(() => expect(isDisabled(t.booking.submit)).toBe(false));
  await press('button', t.booking.submit);
  expect(await screen.findByText(t.booking.error.course_finished)).toBeTruthy();
});
