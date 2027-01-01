import { counted } from '@ab/core';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { maryam, MON_19 } from '@/booking/testing/fixtures';
import { dayLine } from '@/booking/shared/picks';
import { t } from '@ab/mobile-kit';
import { localDay } from '@/core/lib/money/format';
import { fakeNow } from '@/test/fake-now';
import { renderWithQuery } from '@/test/query';
import { daysText } from '@/sales-course/lib/course-days';
import { dropDay, pickDay, weeklyAsked } from '@/booking/testing/course-days';
import { isDisabled, press, salesClient } from '@/sales-course/testing/course-test-utils';
import { CourseScreen } from '@/sales-course/screens/CourseScreen';
import { STUDENT_ID, SUB_ID } from '@/sales-course/testing/fixtures';
import {
  changeApi,
  changeBody,
  changeSundayToMonday,
  NOW,
  runningCourse,
  SUN_4,
  THU_1,
  TZ,
} from './change-test-setup';
import { byPath, mockCall } from '@ab/testing/mock-call';

const R24 = { tz: 'Asia/Riyadh', cycle: '24' } as const;

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({
  router: { back: jest.fn(), canDismiss: () => true, replace: jest.fn(), push: jest.fn() },
  useLocalSearchParams: () => ({ studentId: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc' }),
}));

const CHANGE = '/sales/booking/course/change';
const sent = (path: string) =>
  mockApi
    .writes()
    .map((r): [string, string, unknown] => [r.method, r.path, r.body])
    .filter((c: unknown[]) => c[1] === path);
const reads = (prefix: string) =>
  mockApi
    .reads()
    .map((r): [string] => [r.path])
    .map((c: unknown[]) => String(c[0]))
    .filter((p) => p.startsWith(prefix));

beforeEach(() => {
  jest.clearAllMocks();
  mockApi.clear();
  fakeNow(NOW);
  mockApi.onRead(byPath(changeApi().fetch));
  mockApi.onWrite(async ({ method: _m, path }) =>
    path === `${CHANGE}/check`
      ? { conflicts: [], remaining: 5, endsOn: '2026-10-29' }
      : {
          subscriptionId: SUB_ID,
          ruleIds: ['9a1b2c3d-0000-4000-8000-000000000001', '9a1b2c3d-0000-4000-8000-000000000002'],
          endsOn: '2026-10-29',
        },
  );
});
afterEach(() => jest.useRealTimers());

test('a running course shows its days and «تغيير أيام الحلقات» instead of the refusal', async () => {
  await renderWithQuery(<CourseScreen />, salesClient());
  expect(
    await screen.findByText(
      t.booking.courseChange.currentDays.replace('{days}', daysText(runningCourse.days, TZ, R24)),
    ),
  ).toBeTruthy();
  expect(screen.getByRole('button', { name: t.booking.courseChange.changeDays })).toBeTruthy();
  expect(screen.queryByText(t.booking.courseBlocked.course_exists)).toBeNull();
});

test('the days come prefilled from today, the course’s own lessons not busy; «التالي» is not held on the client', async () => {
  await renderWithQuery(<CourseScreen />, salesClient());
  await press('button', t.booking.courseChange.changeDays);
  expect(await screen.findAllByText(dayLine(THU_1, TZ, R24))).not.toHaveLength(0);
  expect(screen.getAllByText(dayLine(SUN_4, TZ, R24))).not.toHaveLength(0);
  // Only the series check knows nothing changed (400 no_change), so next opens once read.
  await waitFor(() => expect(isDisabled(t.booking.next)).toBe(false));
  await dropDay(0);
  await pickDay(1, '19:00'); // Sunday → Monday 19:00
  expect(screen.getAllByText(dayLine(MON_19, TZ, R24))).not.toHaveLength(0);
  expect(isDisabled(t.booking.next)).toBe(false);
  await fireEvent.press(screen.getByRole('checkbox', { name: t.enums.weekday['6'] }));
  expect(screen.getByText(counted(t.courseDays.mostReached, 2))).toBeTruthy(); // a third day
  expect(screen.getByRole('checkbox', { name: t.enums.weekday['6'] })).not.toBeChecked();
  expect(isDisabled(t.booking.next)).toBe(false);
  const weekly = weeklyAsked(reads('/sales/booking/weekly-slots'));
  expect(weekly.get('teacherId')).toBe(maryam.id);
  expect(weekly.get('durationMin')).toBe('45');
  expect(weekly.get('studentIds')).toBe(STUDENT_ID);
  expect(weekly.get('excludeCourse')).toBe(SUB_ID);
  expect(weekly.get('weeks')).toBe('8');
});

test('the review: the current and new days, what is left and the new last day; «احفظ» posts once', async () => {
  const { router } = jest.requireMock<{ router: { back: jest.Mock } }>('expo-router');
  await renderWithQuery(<CourseScreen />, salesClient());
  await press('button', t.booking.courseChange.changeDays);
  await changeSundayToMonday();
  expect(await screen.findByText(counted(t.booking.courseChange.remaining, 5))).toBeTruthy();
  const days = (
    key: 'currentDays' | 'newDays',
    list: { weekday: number; startTimeLocal: string }[],
  ) => t.booking.courseChange[key].replace('{days}', daysText(list, TZ, R24));
  expect(screen.getByText(days('currentDays', runningCourse.days))).toBeTruthy();
  const monday = [
    { weekday: 1, startTimeLocal: '19:00' },
    { weekday: 4, startTimeLocal: '18:00' },
  ];
  expect(screen.getByText(days('newDays', monday))).toBeTruthy();
  const tree = JSON.stringify(screen.toJSON());
  expect(tree.indexOf(days('newDays', monday))).toBeLessThan(
    tree.indexOf(counted(t.booking.courseChange.remaining, 5)),
  );
  const end = t.booking.courseChange.newEnd.replace('{date}', localDay('2026-10-29'));
  expect(screen.getByText(end)).toBeTruthy();
  expect(sent(`${CHANGE}/check`)[0]?.[2]).toMatchObject(changeBody);
  await waitFor(() => expect(isDisabled(t.booking.courseChange.submit)).toBe(false));
  await press('button', t.booking.courseChange.submit);

  expect(await screen.findByText(t.booking.courseChange.done)).toBeTruthy();
  const [post] = sent(CHANGE);
  expect(post?.[0]).toBe('POST');
  expect(post?.[2]).toEqual({
    ...changeBody,
    clientRequestId: expect.stringMatching(/^[0-9a-f-]{36}$/),
  });
  await press('button', t.salesMoney.done);
  expect(router.back).toHaveBeenCalled();
});

test('«رجوع» from the days goes back to the course screen', async () => {
  await renderWithQuery(<CourseScreen />, salesClient());
  await press('button', t.booking.courseChange.changeDays);
  await screen.findByText(t.courseDays.title);
  await press('button', t.common.back);
  expect(
    await screen.findByRole('button', { name: t.booking.courseChange.changeDays }),
  ).toBeTruthy();
  expect(sent(`${CHANGE}/check`)).toHaveLength(0);
});
