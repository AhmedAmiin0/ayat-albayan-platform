import { counted } from '@ab/core';
import { pickUpToProgress } from '@ab/schedule';
import { screen, waitFor } from '@testing-library/react-native';
import { dropDay } from '@/booking/testing/course-days';
import { noAvailability } from '@/booking/testing/fixtures';
import { dayLine } from '@/booking/shared/picks';
import { t } from '@ab/mobile-kit';
import { localDay } from '@/core/lib/money/format';
import { fakeNow } from '@/test/fake-now';
import { renderWithQuery } from '@/test/query';
import { daysText } from '@/sales-course/lib/course-days';
import { fakeCourseApi, isDisabled, pressEnabled, salesClient } from '@/sales-course/testing/course-test-utils';
import { CourseScreen } from '@/sales-course/screens/CourseScreen';
import { bookedCourse, courseView, SUB_ID } from '@/sales-course/testing/fixtures';
import { byPath, mockCall } from '@ab/testing/mock-call';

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

const TZ = 'Asia/Riyadh';
const sent = (path: string) =>
  mockApi
    .writes()
    .map((r): [string, string, unknown] => [r.method, r.path, r.body])
    .filter((c: unknown[]) => c[1] === path);
const serve = (patch: Parameters<typeof courseView>[0]) =>
  mockApi.onRead(byPath(fakeCourseApi(courseView(patch)).fetch));

beforeEach(() => {
  jest.clearAllMocks();
  mockApi.clear();
  fakeNow(new Date('2026-10-01T00:00:00Z')); // Thursday 1 Oct, 03:00 Riyadh
  mockApi.onWrite(() => ({ conflicts: [] }));
});
afterEach(() => jest.useRealTimers());

test('a previous course and a start weeks in the past: the days land in the coming week, from today', async () => {
  const sub = {
    id: SUB_ID,
    package: '8' as const,
    duration: 45 as const,
    lessons_total: 8,
    starts_on: '2026-09-01',
  };
  serve({ subscription: sub, previous: bookedCourse({ endsOn: '2026-08-20' }) });
  await renderWithQuery(<CourseScreen />, salesClient());
  const hint = t.booking.courseChange.continueHint
    .replace('{days}', daysText(bookedCourse().days, TZ, R24))
    .replace('{date}', localDay('2026-10-01'));
  expect(await screen.findByText(hint)).toBeTruthy();
  await pressEnabled(t.booking.courseChange.continueSameDays);
  expect(await screen.findByText(dayLine('2026-10-01T15:00:00.000Z', TZ, R24))).toBeTruthy(); // today 18:00
  expect(screen.getByText(dayLine('2026-10-04T14:00:00.000Z', TZ, R24))).toBeTruthy(); // Sunday 17:00
  expect(sent('/sales/booking/check')[0]?.[2]).toMatchObject({
    startsOn: '2026-10-01',
    startTimeLocal: '18:00',
    dayTimes: [{ weekday: 0, startTimeLocal: '17:00' }],
  });
});

test('a plan of more days a week: «تابِع» books the previous fewer days, with the fewer-days note', async () => {
  serve({ perWeek: 3, previous: bookedCourse() });
  await renderWithQuery(<CourseScreen />, salesClient());
  await pressEnabled(t.booking.courseChange.continueSameDays);
  expect(await screen.findByText(t.booking.fewerDaysNote)).toBeTruthy();
  await waitFor(() => expect(isDisabled(t.booking.submit)).toBe(false));
});

test('a plan of fewer days a week: said so, no «تابِع»; «عدّل الأيام السابقة» opens the days, prefilled, to remove one', async () => {
  serve({ perWeek: 1, previous: bookedCourse() });
  await renderWithQuery(<CourseScreen />, salesClient());
  const adjust = counted(t.booking.courseChange.continueAdjust, 1).replace(
    '{days}',
    daysText(bookedCourse().days, TZ, R24),
  );
  expect(await screen.findByText(adjust)).toBeTruthy();
  expect(
    screen.queryByRole('button', { name: t.booking.courseChange.continueSameDays }),
  ).toBeNull();
  await pressEnabled(t.booking.courseChange.adjustDays);
  await screen.findByText(t.courseDays.title);
  expect(screen.getAllByText(dayLine('2026-10-11T14:00:00.000Z', TZ, R24))).not.toHaveLength(0);
  expect(screen.getAllByText(dayLine('2026-10-15T15:00:00.000Z', TZ, R24))).not.toHaveLength(0);
  expect(screen.getByText(pickUpToProgress(t.booking, 2, 1) ?? '')).toBeTruthy();
  expect(isDisabled(t.booking.next)).toBe(true);
  expect(sent('/sales/booking/check')).toHaveLength(0);
  await dropDay(4);
  await waitFor(() => expect(isDisabled(t.booking.next)).toBe(false));
});

test.each([
  ['no longer listed', 'ffffffff-ffff-4fff-8fff-ffffffffffff'],
  ['without free time', noAvailability.id],
])(
  'the previous teacher %s: said so, «تابِع» disabled, «اختر أيامًا أخرى» still there',
  async (_why, teacherId) => {
    serve({ previous: bookedCourse({ teacherId }) });
    await renderWithQuery(<CourseScreen />, salesClient());
    expect(await screen.findByText(t.booking.courseChange.teacherUnavailable)).toBeTruthy();
    expect(isDisabled(t.booking.courseChange.continueSameDays)).toBe(true);
    expect(isDisabled(t.booking.courseChange.pickOtherDays)).toBe(false);
  },
);

test('a bookable previous teacher: no unavailable line', async () => {
  serve({ previous: bookedCourse() });
  await renderWithQuery(<CourseScreen />, salesClient());
  await screen.findByRole('button', { name: t.booking.courseChange.continueSameDays });
  await waitFor(() =>
    expect(
      mockApi
        .reads()
        .map((r): [string] => [r.path])
        .some((c: unknown[]) => String(c[0]).startsWith('/sales/booking/teachers')),
    ).toBe(true),
  );
  await waitFor(() => expect(isDisabled(t.booking.courseChange.continueSameDays)).toBe(false));
  expect(screen.queryByText(t.booking.courseChange.teacherUnavailable)).toBeNull();
});
