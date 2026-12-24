import { courseKeys } from '@ab/client-core';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { booked, SUN_17 } from '@/booking/testing/fixtures';
import { t } from '@ab/mobile-kit';
import { fakeNow } from '@/test/fake-now';
import { createTestQueryClient, renderWithQuery } from '@/test/query';
import {
  fakeCourseApi,
  isDisabled,
  press,
  walkToReview,
} from '@/sales-course/testing/course-test-utils';
import { CourseScreen } from '@/sales-course/screens/CourseScreen';
import { courseView, STUDENT_ID } from '@/sales-course/testing/fixtures';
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

test('a double tap books once: the button stays busy until the answer', async () => {
  const answers: ((v: unknown) => void)[] = [];
  mockApi.onWrite(({ path }) =>
    path === '/booking/check'
      ? Promise.resolve({ conflicts: [] })
      : new Promise((r) => answers.push(r)),
  );
  await renderWithQuery(<CourseScreen />);
  await walkToReview();
  await waitFor(() => expect(isDisabled(t.booking.submit)).toBe(false));
  await press('button', t.booking.submit);
  await fireEvent.press(await screen.findByRole('button', { name: t.booking.submitting }));
  expect(sent('/booking')).toHaveLength(1);
  answers[0]?.(booked(SUN_17));
  expect(await screen.findByText(t.booking.booked)).toBeTruthy();
});

test('a retry after a lost answer re-sends the same request id (rule 8)', async () => {
  let first = true;
  mockApi.onWrite(async ({ path }) => {
    if (path === '/booking/check') return { conflicts: [] };
    if (!first) return booked(SUN_17);
    first = false;
    throw new TypeError('Network request failed');
  });
  await renderWithQuery(<CourseScreen />);
  await walkToReview();
  await waitFor(() => expect(isDisabled(t.booking.submit)).toBe(false));
  await press('button', t.booking.submit);
  await waitFor(() => expect(isDisabled(t.booking.submit)).toBe(false));
  await press('button', t.booking.submit);
  expect(await screen.findByText(t.booking.booked)).toBeTruthy();
  const ids = sent('/booking').map((r) => Reflect.get(Object(r.body), 'clientRequestId'));
  expect(ids).toHaveLength(2);
  expect(ids[1]).toBe(ids[0]);
});

test('after booking, the course card, the student page and the schedule read again', async () => {
  const client = createTestQueryClient();
  const keys = [courseKeys.card(STUDENT_ID, 'admin'), ['students', STUDENT_ID], ['lessons', 'x']];
  for (const key of keys) client.setQueryData(key, {});
  await renderWithQuery(<CourseScreen />, client);
  await walkToReview();
  await waitFor(() => expect(isDisabled(t.booking.submit)).toBe(false));
  await press('button', t.booking.submit);
  await screen.findByText(t.booking.booked);
  const stale = keys.map((key) => client.getQueryState(key)?.isInvalidated);
  expect(stale).toEqual([true, true, true]);
});
