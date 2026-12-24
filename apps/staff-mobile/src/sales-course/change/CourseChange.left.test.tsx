import { waitFor } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { fakeNow } from '@/test/fake-now';
import { renderWithQuery } from '@/test/query';
import { weeklyAsked } from '@/booking/testing/course-days';
import { isDisabled, press, salesClient } from '@/sales-course/testing/course-test-utils';
import { CourseScreen } from '@/sales-course/screens/CourseScreen';
import { bookedCourse, courseView, SUB_ID } from '@/sales-course/testing/fixtures';
import { changeApi, NOW } from './change-test-setup';
import { byPath, mockCall } from '@ab/testing/mock-call';

// Mid-course the change books only the lessons left (courseRemaining), so the busy span ends with
// the course: Thursday 1 to Thursday 15 Oct holds 5 of its 8 lessons.
const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({
  router: { back: jest.fn(), canDismiss: () => true, replace: jest.fn(), push: jest.fn() },
  useLocalSearchParams: () => ({ studentId: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc' }),
}));

const asked = (name: string) =>
  weeklyAsked(
    mockApi
      .reads()
      .map((r) => r.path)
      .filter((p) => p.startsWith('/sales/booking/weekly-slots')),
  ).get(name);

const midCourse = bookedCourse({ subscriptionId: SUB_ID, endsOn: '2026-10-15' });

beforeEach(() => {
  jest.clearAllMocks();
  mockApi.clear();
  fakeNow(NOW);
  mockApi.onRead(
    byPath(changeApi(courseView({ blocked: 'course_exists', current: midCourse })).fetch),
  );
});
afterEach(() => jest.useRealTimers());

test('mid-course the weekly read spans the lessons left, not the full count', async () => {
  await renderWithQuery(<CourseScreen />, salesClient());
  await press('button', t.booking.courseChange.changeDays);
  await waitFor(() => expect(isDisabled(t.booking.next)).toBe(false));
  expect(asked('weeks')).toBe('5');
});

test('a course of 40 minutes looks for its days at 40, never at a length it is not', async () => {
  const current = { ...midCourse, durationMin: 40 };
  mockApi.onRead(byPath(changeApi(courseView({ blocked: 'course_exists', current })).fetch));
  await renderWithQuery(<CourseScreen />, salesClient());
  await press('button', t.booking.courseChange.changeDays);
  await waitFor(() => expect(asked('durationMin')).toBe('40'));
});
