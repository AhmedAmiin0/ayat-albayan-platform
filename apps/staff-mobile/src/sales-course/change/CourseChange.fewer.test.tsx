import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { fakeNow } from '@/test/fake-now';
import { renderWithQuery } from '@/test/query';
import { counted } from '@ab/core';
import { dropDay, pickDay } from '@/booking/testing/course-days';
import { isDisabled, press, pressEnabled, salesClient } from '@/sales-course/testing/course-test-utils';
import { CourseScreen } from '@/sales-course/screens/CourseScreen';
import { bookedCourse, courseView, SUB_ID } from '@/sales-course/testing/fixtures';
import { changeApi, NOW, THU_1 } from './change-test-setup';
import { byPath, mockCall } from '@ab/testing/mock-call';

// The running course has two days a week (Thursday 18:00, Sunday 17:00): keeping one is allowed,
// and its remaining lessons run over more weeks.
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
    .map((r): [string, unknown] => [r.path, r.body])
    .filter((c) => c[0] === path);
const sunday = { name: t.enums.weekday['0'], checked: true };
const saturday = { name: t.enums.weekday['6'] };

beforeEach(() => {
  jest.clearAllMocks();
  mockApi.clear();
  fakeNow(NOW);
  mockApi.onRead(byPath(changeApi().fetch));
  mockApi.onWrite(async ({ path }) =>
    path === `${CHANGE}/check`
      ? { conflicts: [], remaining: 5, endsOn: '2026-11-26' }
      : {
          subscriptionId: SUB_ID,
          ruleIds: ['9a1b2c3d-0000-4000-8000-000000000001'],
          endsOn: '2026-11-26',
        },
  );
});
afterEach(() => jest.useRealTimers());

test('one day of the two: the review notes the fewer days, and «احفظ» saves the one day', async () => {
  await renderWithQuery(<CourseScreen />, salesClient());
  await press('button', t.booking.courseChange.changeDays);
  await screen.findByRole('checkbox', sunday);
  await dropDay(0);
  expect(screen.getByText(t.booking.fewerDaysNote)).toBeTruthy();
  await pressEnabled(t.booking.next);
  await screen.findByRole('button', { name: t.booking.courseChange.submit });
  expect(screen.getByText(t.booking.fewerDaysNote)).toBeTruthy();
  await waitFor(() => expect(isDisabled(t.booking.courseChange.submit)).toBe(false));
  await press('button', t.booking.courseChange.submit);
  expect(await screen.findByText(t.booking.courseChange.done)).toBeTruthy();
  expect(sent(CHANGE)[0]?.[1]).toMatchObject({
    byday: [4],
    startTimeLocal: '18:00',
    startsAt: THU_1,
  });
});

test('a third day is refused aloud; a day swapped keeps two and next opens on them', async () => {
  await renderWithQuery(<CourseScreen />, salesClient());
  await press('button', t.booking.courseChange.changeDays);
  await fireEvent.press(await screen.findByRole('checkbox', saturday));
  expect(screen.getByText(counted(t.courseDays.mostReached, 2))).toBeTruthy();
  expect(screen.getByRole('checkbox', saturday)).not.toBeChecked();
  await dropDay(0);
  await pickDay(1, '19:00');
  await waitFor(() => expect(isDisabled(t.booking.next)).toBe(false));
  expect(screen.queryByText(t.booking.fewerDaysNote)).toBeNull();
});

test('a custom count keeps its own two days as the most: one day is noted on the review too', async () => {
  const custom = bookedCourse({ subscriptionId: SUB_ID, endsOn: '2026-10-29', perWeek: null });
  mockApi.onRead(
    byPath(changeApi(courseView({ blocked: 'course_exists', current: custom })).fetch),
  );
  await renderWithQuery(<CourseScreen />, salesClient());
  await press('button', t.booking.courseChange.changeDays);
  await fireEvent.press(await screen.findByRole('checkbox', saturday));
  expect(screen.getByText(counted(t.courseDays.mostReached, 2))).toBeTruthy();
  await dropDay(0);
  await pressEnabled(t.booking.next);
  await screen.findByRole('button', { name: t.booking.courseChange.submit });
  expect(screen.getByText(t.booking.fewerDaysNote)).toBeTruthy();
  await waitFor(() => expect(isDisabled(t.booking.courseChange.submit)).toBe(false));
});
