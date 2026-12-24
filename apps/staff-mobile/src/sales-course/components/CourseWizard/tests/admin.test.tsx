import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { pickDay } from '@/booking/testing/course-days';
import { booked, maryam, SUN_17 } from '@/booking/testing/fixtures';
import { ApiError, t } from '@ab/mobile-kit';
import { fakeNow } from '@/test/fake-now';
import { renderWithQuery } from '@/test/query';
import {
  fakeCourseApi,
  isDisabled,
  press,
  walkToReview,
} from '@/sales-course/testing/course-test-utils';
import { CourseScreen } from '@/sales-course/screens/CourseScreen';
import { bookedCourse, courseView, STUDENT_ID, SUB_ID } from '@/sales-course/testing/fixtures';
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

const sent = (path: string) => mockApi.writes().filter((r) => r.path === path);
const serve = (view = courseView()) =>
  mockApi.onRead(byPath(fakeCourseApi(view, '/booking').fetch));

// The default test sign-in is an admin (booking.write, no self.sales): the staff routes.
beforeEach(() => {
  fakeNow(new Date('2026-10-02T06:00:00Z'));
  jest.clearAllMocks();
  mockApi.clear();
  serve();
  mockApi.onWrite(async ({ path }) =>
    path === '/booking/check' ? { conflicts: [] } : booked(SUN_17),
  );
});
afterEach(() => jest.useRealTimers());

test('an admin reads /booking/course and books at once through POST /booking, naming the package', async () => {
  await renderWithQuery(<CourseScreen />);
  await walkToReview();
  await waitFor(() => expect(isDisabled(t.booking.submit)).toBe(false));
  await press('button', t.booking.submit);
  expect(await screen.findByText(t.booking.booked)).toBeTruthy();
  const paths = mockApi.reads().map((r) => r.path);
  expect(paths).toContain(`/booking/course?studentId=${STUDENT_ID}`);
  expect(paths.some((p) => p.startsWith('/sales/'))).toBe(false);
  expect(sent('/booking/check')[0]?.body).toMatchObject({ subscriptionId: SUB_ID });
  const [post] = sent('/booking');
  expect(post?.body).toMatchObject({
    kind: 'package',
    subscriptionId: SUB_ID,
    studentIds: [STUDENT_ID],
  });
  expect(post?.body).not.toHaveProperty('invoice');
  expect(sent('/sales/booking/course/draft')).toHaveLength(0);
  expect(screen.queryByText(t.courseDraft.held)).toBeNull();
});

test('a custom lesson count (no days a week) is the admin’s to book: up to seven days', async () => {
  const sub = {
    id: SUB_ID,
    package: null,
    duration: 45 as const,
    lessons_total: 10,
    starts_on: '2026-10-04',
  };
  serve(courseView({ subscription: sub, perWeek: null }));
  await renderWithQuery(<CourseScreen />);
  await fireEvent.press(await screen.findByText(maryam.display_name_ar));
  await pickDay(0, '17:00');
  await pickDay(2, '17:00');
  await pickDay(4, '18:00');
  await press('button', t.booking.next);
  await waitFor(() => expect(isDisabled(t.booking.submit)).toBe(false));
  expect(screen.queryByText(t.booking.courseBlocked.custom_count_admin)).toBeNull();
});

test('no active package: the admin is told to record its payment first', async () => {
  serve(courseView({ subscription: null, perWeek: null, blocked: 'subscription_required' }));
  await renderWithQuery(<CourseScreen />);
  expect(await screen.findByText(t.booking.courseBlockedAdmin.subscription_required)).toBeTruthy();
});

test('a course already booked: its line points to the course card, no assistant change flow', async () => {
  serve(
    courseView({ blocked: 'course_exists', current: bookedCourse({ subscriptionId: SUB_ID }) }),
  );
  await renderWithQuery(<CourseScreen />);
  expect(await screen.findByText(t.booking.courseBlockedAdmin.course_exists)).toBeTruthy();
  const change = { name: t.booking.courseChange.changeDays };
  expect(screen.queryByRole('button', change)).toBeNull();
});

test('a clash: 409 conflict shown with «اختر موعدًا آخر», back to the days', async () => {
  const clash = {
    kind: 'teacher_busy',
    startsAt: '2026-10-11T14:00:00.000Z',
    endsAt: '2026-10-11T14:45:00.000Z',
  };
  mockApi.onWrite(async ({ path }) => {
    if (path === '/booking/check') return { conflicts: [] };
    throw new ApiError(409, { code: 'conflict', message: 'x', conflicts: [clash] });
  });
  await renderWithQuery(<CourseScreen />);
  await walkToReview();
  await waitFor(() => expect(isDisabled(t.booking.submit)).toBe(false));
  await press('button', t.booking.submit);
  await press('button', t.booking.changeSlot);
  expect(await screen.findByText(t.courseDays.title)).toBeTruthy();
});
