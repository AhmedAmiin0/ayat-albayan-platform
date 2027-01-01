import { counted } from '@ab/core';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { pickDay, weeklyAsked } from '@/booking/testing/course-days';
import { booked, maryam, SUN_17, THU_18 } from '@/booking/testing/fixtures';
import { dayLine } from '@/booking/shared/picks';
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
import { courseView, STUDENT_ID } from '@/sales-course/testing/fixtures';
import { fakeNow } from '@/test/fake-now';
import { byPath, mockCall } from '@ab/testing/mock-call';

const R24 = { tz: 'Asia/Riyadh', cycle: '24' } as const;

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

const sent = (path: string) =>
  mockApi
    .writes()
    .map((r): [string, string, unknown] => [r.method, r.path, r.body])
    .filter((c: unknown[]) => c[1] === path);

// The picked lessons (from Sunday 4 Oct 2026) lie ahead: «now» is Friday 2 Oct.
beforeEach(() => {
  fakeNow(new Date('2026-10-02T06:00:00Z'));
  jest.clearAllMocks();
  mockApi.clear();
  mockParams.current = { studentId: STUDENT_ID };
  mockApi.onRead(byPath(fakeCourseApi().fetch));
  mockApi.onWrite(async ({ method: _m, path }) =>
    path === '/sales/booking/check' ? { conflicts: [] } : booked(SUN_17),
  );
});
afterEach(() => jest.useRealTimers());

test('a course she cannot book says why, and offers no wizard', async () => {
  mockApi.onRead(byPath(fakeCourseApi(courseView({ blocked: 'course_exists' })).fetch));
  await renderWithQuery(<CourseScreen />, salesClient());
  expect(await screen.findByText(t.booking.courseBlocked.course_exists)).toBeTruthy();
  expect(mockApi.reads()).toContainEqual({
    method: 'GET',
    path: `/sales/booking/course?studentId=${STUDENT_ID}`,
  });
  expect(screen.queryByText(maryam.display_name_ar)).toBeNull();
});

test('teacher → up to the plan’s days, each with its time → review → «احجز» posts the course', async () => {
  await renderWithQuery(<CourseScreen />, salesClient());
  await fireEvent.press(await screen.findByText(maryam.display_name_ar));
  expect(await screen.findByText(t.booking.noDays)).toBeTruthy();
  const asked = () => weeklyAsked(mockApi.reads().map((read) => read.path));
  await waitFor(() => expect(asked().get('durationMin')).toBe('45')); // the subscription's length
  expect(asked().get('weeks')).toBe('8');
  await pickDay(0, '17:00'); // Sunday, Riyadh
  expect(screen.getByText(t.booking.fewerDaysNote)).toBeTruthy(); // one day of two books too
  expect(isDisabled(t.booking.next)).toBe(false);
  await pickDay(4, '18:00'); // Thursday
  expect(screen.queryByText(t.booking.fewerDaysNote)).toBeNull();
  await press('button', t.booking.next);

  expect(await screen.findByText(dayLine(SUN_17, 'Asia/Riyadh', R24))).toBeTruthy();
  expect(screen.getByText(dayLine(THU_18, 'Asia/Riyadh', R24))).toBeTruthy();
  const ends = counted(t.booking.courseEnds, 8).replace('{date}', localDay('2026-10-29'));
  expect(screen.getByText(ends)).toBeTruthy();
  expect(await screen.findByText(t.booking.seriesFree)).toBeTruthy();
  await waitFor(() => expect(isDisabled(t.booking.submit)).toBe(false));
  await press('button', t.booking.submit);

  expect(await screen.findByText(t.booking.booked)).toBeTruthy();
  const [check] = sent('/sales/booking/check');
  const [post] = sent('/sales/booking');
  const body = {
    kind: 'package',
    studentIds: [STUDENT_ID],
    teacherId: maryam.id,
    byday: [0, 4],
    startTimeLocal: '17:00',
    dayTimes: [{ weekday: 4, startTimeLocal: '18:00' }],
    tz: 'Asia/Riyadh',
    durationMin: 45,
    package: '8',
  };
  expect(check?.[2]).toMatchObject(body);
  expect(post?.[2]).toMatchObject({
    ...body,
    clientRequestId: expect.stringMatching(/^[0-9a-f-]{36}$/),
  });
  expect(post?.[2]).not.toHaveProperty('invoice');
});

test('a clash in any week keeps «احجز» disabled (no override for the assistant)', async () => {
  mockApi.onWrite(async () => ({
    conflicts: [
      {
        kind: 'teacher_busy',
        startsAt: '2026-10-22T15:00:00.000Z',
        endsAt: '2026-10-22T15:45:00.000Z',
      },
    ],
  }));
  await renderWithQuery(<CourseScreen />, salesClient());
  await walkToReview();
  expect(await screen.findByRole('button', { name: t.booking.changeSlot })).toBeTruthy();
  expect(isDisabled(t.booking.submit)).toBe(true);
  expect(sent('/sales/booking')).toHaveLength(0);
});

test('opened after «احفظ الاشتراك»: the transfer can come first, and follows the booking', async () => {
  mockParams.current = { studentId: STUDENT_ID, phone: '+966501112223', subscriptionId: 'sub-1' };
  const { router } = jest.requireMock<{ router: { replace: jest.Mock } }>('expo-router');
  await renderWithQuery(<CourseScreen />, salesClient());
  // The wizard first: the loading screen's own transfer button unmounts once the course is read.
  await screen.findByText(maryam.display_name_ar);
  await press('button', t.salesMoney.stepTransfer);
  const transfer = {
    pathname: '/inbox/sales-transfer',
    params: { phone: '+966501112223', subscriptionId: 'sub-1' },
  };
  expect(router.replace).toHaveBeenLastCalledWith(transfer);
  router.replace.mockClear();
  await walkToReview();
  await waitFor(() => expect(isDisabled(t.booking.submit)).toBe(false));
  await press('button', t.booking.submit);
  await press('button', t.salesMoney.stepTransfer);
  expect(router.replace).toHaveBeenLastCalledWith(transfer);
});
