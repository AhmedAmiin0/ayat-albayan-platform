import type { Query } from '@tanstack/react-query';
import { act, screen, waitFor } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { maryam } from '@/booking/testing/fixtures';
import { CourseScreen } from '@/sales-course/screens/CourseScreen/CourseScreen';
import { fakeCourseApi, isDisabled, salesClient } from '@/sales-course/testing/course-test-utils';
import { bookedCourse, courseView } from '@/sales-course/testing/fixtures';
import { fakeNow } from '@/test/fake-now';
import { renderWithQuery } from '@/test/query';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({
  router: { back: jest.fn(), canGoBack: () => true, replace: jest.fn(), push: jest.fn() },
  useLocalSearchParams: () => ({ studentId: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc' }),
}));

const { continueSameDays, pickOtherDays, teacherUnavailable } = t.booking.courseChange;
const view = courseView({ previous: bookedCourse() });
const isTeachers = ({ queryKey }: Query) => JSON.stringify(queryKey).includes('teachers');

/** The course view as usual; the teacher list answers `teachers` instead. */
function serve(teachers: () => Promise<unknown>) {
  const { fetch } = fakeCourseApi(view);
  mockApi.onRead(({ path }) =>
    path.startsWith('/sales/booking/teachers') ? teachers() : fetch(path),
  );
}

beforeEach(() => {
  jest.clearAllMocks();
  mockApi.clear();
  fakeNow(new Date('2026-10-01T00:00:00Z'));
});
afterEach(() => jest.useRealTimers());

test('the list was read once, then asking again failed: the error alone, «تابِع» waits', async () => {
  const client = salesClient();
  let fails = false;
  serve(() => (fails ? Promise.reject(new Error('offline')) : Promise.resolve([maryam])));
  await renderWithQuery(<CourseScreen />, client);
  await waitFor(() => expect(isDisabled(continueSameDays)).toBe(false));
  fails = true;
  await act(() => client.refetchQueries({ predicate: isTeachers }));
  expect(await screen.findByText(t.common.error)).toBeTruthy();
  expect(isDisabled(continueSameDays)).toBe(true);
  expect(screen.queryByText(teacherUnavailable)).toBeNull();
});

test('a girl’s earlier teacher who is no longer hers: unavailable, other days stay open', async () => {
  serve(async () => [{ ...maryam, id: 'another-woman', girl_list: 'women_only' }]);
  await renderWithQuery(<CourseScreen />, salesClient());
  expect(await screen.findByText(teacherUnavailable)).toBeTruthy();
  expect(isDisabled(continueSameDays)).toBe(true);
  expect(isDisabled(pickOtherDays)).toBe(false);
  const { id, program } = view.student;
  const path = `/sales/booking/teachers?program=${program}&studentId=${id}`;
  expect(mockApi.reads()).toContainEqual({ method: 'GET', path });
});
