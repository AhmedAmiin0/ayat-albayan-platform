import { counted } from '@ab/core';
import { screen, waitFor } from '@testing-library/react-native';
import { booked, SUN_17 } from '@/booking/testing/fixtures';
import { t } from '@ab/mobile-kit';
import { localDay } from '@/core/lib/money/format';
import { renderWithQuery } from '@/test/query';
import {
  isDisabled,
  fakeCourseApi,
  press,
  walkToReview,
  salesClient,
} from '@/sales-course/testing/course-test-utils';
import { CourseScreen } from '@/sales-course/screens/CourseScreen';
import { courseView, SUB_ID } from '@/sales-course/testing/fixtures';
import { fakeNow } from '@/test/fake-now';
import { byPath, mockCall } from '@ab/testing/mock-call';

// 1 of the 8 lessons was taken before the platform → the course books 7.
const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({
  router: { back: jest.fn(), canGoBack: () => true, replace: jest.fn(), push: jest.fn() },
  useLocalSearchParams: () => ({ studentId: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc' }),
}));

const subscription = {
  id: SUB_ID,
  package: '8' as const,
  duration: 45 as const,
  lessons_total: 8,
  lessons_used_before: 1,
  starts_on: '2026-10-04',
};

// The picked lessons (from Sunday 4 Oct 2026) lie ahead: «now» is Friday 2 Oct.
beforeEach(() => {
  fakeNow(new Date('2026-10-02T06:00:00Z'));
  jest.clearAllMocks();
  mockApi.clear();
  mockApi.onRead(byPath(fakeCourseApi(courseView({ subscription })).fetch));
  mockApi.onWrite(async ({ method: _m, path }) =>
    path === '/sales/booking/check' ? { conflicts: [] } : booked(SUN_17),
  );
});
afterEach(() => jest.useRealTimers());

test('the review and the done screen end the course on its 7th lesson (total − before)', async () => {
  await renderWithQuery(<CourseScreen />, salesClient());
  await walkToReview();
  const ends = counted(t.booking.courseEnds, 7).replace('{date}', localDay('2026-10-25'));
  expect(await screen.findByText(ends)).toBeTruthy();
  expect(
    screen.queryByText(counted(t.booking.courseEnds, 8).replace('{date}', localDay('2026-10-29'))),
  ).toBeNull();
  await waitFor(() => expect(isDisabled(t.booking.submit)).toBe(false));
  await press('button', t.booking.submit);
  expect(await screen.findByText(t.booking.booked)).toBeTruthy();
  expect(screen.getByText(ends)).toBeTruthy();
});

test('a student added to another course: the review ends on the last lesson still to book', async () => {
  const left = { ...subscription, lessons_used_before: 0, lessons_to_book: 2 };
  mockApi.onRead(byPath(fakeCourseApi(courseView({ subscription: left })).fetch));
  await renderWithQuery(<CourseScreen />, salesClient());
  await walkToReview();
  const ends = counted(t.booking.courseEnds, 2).replace('{date}', localDay('2026-10-08'));
  expect(await screen.findByText(ends)).toBeTruthy();
});
