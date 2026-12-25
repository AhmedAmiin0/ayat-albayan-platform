import type { BookedCourse } from '@ab/shared';
import { counted } from '@ab/core';
import type { Query } from '@tanstack/react-query';
import { act, screen, waitFor } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { localDay } from '@/core/lib/money/format';
import { fakeNow } from '@/test/fake-now';
import { renderWithQuery } from '@/test/query';
import { daysText } from '@/sales-course/lib/course-days';
import { fakeCourseApi, isDisabled, press, salesClient } from '@/sales-course/testing/course-test-utils';
import { CourseContinue } from './CourseContinue';
import { CourseScreen } from '@/sales-course/screens/CourseScreen';
import { bookedCourse, courseView } from '@/sales-course/testing/fixtures';
import { maryam } from '@/booking/testing/fixtures';
import { mockCall } from '@ab/testing/mock-call';

const R24 = { tz: 'Asia/Riyadh', cycle: '24' } as const;

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({
  router: { back: jest.fn(), canGoBack: () => true, replace: jest.fn(), push: jest.fn() },
  useLocalSearchParams: () => ({ studentId: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc' }),
}));

/** The course view as usual; the teacher list answers `teachers` instead. */
function serve(teachers: () => Promise<unknown>) {
  const api = fakeCourseApi(courseView({ previous: bookedCourse() }));
  mockApi.onRead(({ path }) =>
    path.startsWith('/sales/booking/teachers') ? teachers() : api.fetch(path),
  );
}
const teachersRead = () =>
  mockApi
    .reads()
    .map((r): [string] => [r.path])
    .some((c: unknown[]) => String(c[0]).startsWith('/sales/booking/teachers'));

beforeEach(() => {
  jest.clearAllMocks();
  mockApi.clear();
  fakeNow(new Date('2026-10-01T00:00:00Z'));
});
afterEach(() => jest.useRealTimers());

const isTeachers = (query: Query) => JSON.stringify(query.queryKey).includes('teachers');

const busy = (name: string) =>
  screen.getByRole('button', { name }).props.accessibilityState?.busy === true;

test('the teacher list still loading: «تابِع بنفس الأيام» waits, shown busy, nothing said yet', async () => {
  serve(() => new Promise(() => undefined));
  await renderWithQuery(<CourseScreen />, salesClient());
  await screen.findByRole('button', { name: t.booking.courseChange.continueSameDays });
  await waitFor(() => expect(teachersRead()).toBe(true));
  expect(isDisabled(t.booking.courseChange.continueSameDays)).toBe(true);
  expect(busy(t.booking.courseChange.continueSameDays)).toBe(true);
  expect(screen.queryByText(t.booking.courseChange.teacherUnavailable)).toBeNull();
  expect(isDisabled(t.booking.courseChange.pickOtherDays)).toBe(false);
});

test('the teacher list failed: the error with a retry, never «unavailable»; the retry brings «تابِع» back', async () => {
  const api = fakeCourseApi(courseView({ previous: bookedCourse() }));
  let fails = true;
  serve(() =>
    fails ? Promise.reject(new Error('offline')) : api.fetch('/sales/booking/teachers'),
  );
  await renderWithQuery(<CourseScreen />, salesClient());
  expect(await screen.findByText(t.common.error)).toBeTruthy();
  expect(screen.queryByText(t.booking.courseChange.teacherUnavailable)).toBeNull();
  expect(isDisabled(t.booking.courseChange.continueSameDays)).toBe(true);
  expect(busy(t.booking.courseChange.continueSameDays)).toBe(false);
  expect(isDisabled(t.booking.courseChange.pickOtherDays)).toBe(false);
  fails = false;
  await press('button', t.mobile.retry);
  await waitFor(() => expect(isDisabled(t.booking.courseChange.continueSameDays)).toBe(false));
  expect(screen.queryByText(t.common.error)).toBeNull();
});

test('the list was read once, then asking again failed: the error alone, «تابِع» waits for the retry', async () => {
  const api = fakeCourseApi(courseView({ previous: bookedCourse() }));
  const client = salesClient();
  let fails = false;
  serve(() =>
    fails ? Promise.reject(new Error('offline')) : api.fetch('/sales/booking/teachers'),
  );
  await renderWithQuery(<CourseScreen />, client);
  await waitFor(() => expect(isDisabled(t.booking.courseChange.continueSameDays)).toBe(false));
  fails = true;
  await act(() => client.refetchQueries({ predicate: isTeachers }));
  expect(await screen.findByText(t.common.error)).toBeTruthy();
  expect(isDisabled(t.booking.courseChange.continueSameDays)).toBe(true);
  expect(screen.queryByText(t.booking.courseChange.teacherUnavailable)).toBeNull();
});

test('a girl’s earlier teacher who is no longer hers: unavailable, other days stay open (R-OPEN)', async () => {
  serve(async () => [{ ...maryam, id: 'another-woman', girl_list: 'women_only' }]);
  await renderWithQuery(<CourseScreen />, salesClient());
  expect(await screen.findByText(t.booking.courseChange.teacherUnavailable)).toBeTruthy();
  expect(isDisabled(t.booking.courseChange.continueSameDays)).toBe(true);
  expect(isDisabled(t.booking.courseChange.pickOtherDays)).toBe(false);
  const { id, program } = courseView().student;
  const path = `/sales/booking/teachers?program=${program}&studentId=${id}`;
  expect(mockApi.reads()).toContainEqual({ method: 'GET', path });
});

const teacher = {
  bookable: true,
  pending: false,
  failed: false,
  unavailable: false,
  refetch: jest.fn(),
};
const adjustHint = async (days: BookedCourse['days'], adjustTo: number) => {
  const previous = bookedCourse({ days, perWeek: days.length });
  const props = {
    previous,
    opensOn: '2026-10-11',
    teacher,
    adjustTo,
    onSame: jest.fn(),
    onOther: jest.fn(),
  };
  await renderWithQuery(<CourseContinue {...props} />);
  return counted(t.booking.courseChange.continueAdjust, adjustTo).replace(
    '{days}',
    daysText(days, previous.tz, R24),
  );
};

test('1 → 3 days a week: the target count, never «add or remove one day»', async () => {
  const hint = await adjustHint([{ weekday: 0, startTimeLocal: '17:00' }], 3);
  expect(screen.getByText(hint)).toBeTruthy();
  expect(hint).toMatch(/الباقة الجديدة 3 أيام في الأسبوع، فعدّل الأيام السابقة لتصبح 3 أيام أو أقل$/);
});

test('3 → 1 day a week: one day, in the singular', async () => {
  const days = [0, 2, 4].map((weekday) => ({ weekday, startTimeLocal: '17:00' }));
  const hint = await adjustHint(days, 1);
  expect(screen.getByText(hint)).toBeTruthy();
  expect(hint).toMatch(/الباقة الجديدة يوم واحد في الأسبوع، فعدّل الأيام السابقة لتصبح يومًا واحدًا$/);
  expect(hint).not.toContain('أضف');
});

test('the days saved before the payment: their own line and «عدّل الأيام المحفوظة»', async () => {
  const previous = bookedCourse();
  const props = {
    previous,
    opensOn: '2026-10-11',
    teacher,
    adjustTo: null,
    onSame: jest.fn(),
    onOther: jest.fn(),
  };
  await renderWithQuery(<CourseContinue {...props} saved />);
  const days = daysText(previous.days, previous.tz, R24);
  expect(
    screen.getByText(
      t.booking.courseChange.draftHint
        .replace('{days}', days)
        .replace('{date}', localDay('2026-10-11')),
    ),
  ).toBeTruthy();
  expect(screen.getByText(t.booking.courseChange.draftEdit)).toBeTruthy();
  expect(screen.queryByText(t.booking.courseChange.continueSameDays)).toBeNull();
});
