import { screen, waitFor } from '@testing-library/react-native';
import { ApiError, t } from '@ab/mobile-kit';
import { fakeNow } from '@/test/fake-now';
import { renderWithQuery } from '@/test/query';
import { isDisabled, press, salesClient } from '@/sales-course/testing/course-test-utils';
import { CourseScreen } from '@/sales-course/screens/CourseScreen';
import { changeApi, changeSundayToMonday, NOW } from './change-test-setup';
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

const CHANGE = '/sales/booking/course/change';
const sent = (path: string) =>
  mockApi
    .writes()
    .map((r): [string, string, unknown] => [r.method, r.path, r.body])
    .filter((c: unknown[]) => c[1] === path);
const clash = {
  kind: 'teacher_busy',
  startsAt: '2026-10-08T15:00:00.000Z',
  endsAt: '2026-10-08T15:45:00.000Z',
};

beforeEach(() => {
  jest.clearAllMocks();
  mockApi.clear();
  fakeNow(NOW);
  mockApi.onRead(byPath(changeApi().fetch));
});
afterEach(() => jest.useRealTimers());

async function toReview() {
  await renderWithQuery(<CourseScreen />, salesClient());
  await press('button', t.booking.courseChange.changeDays);
  await changeSundayToMonday();
}

test('a clash: only «اختر موعدًا آخر», no override, nothing saved', async () => {
  mockApi.onWrite(() => ({ conflicts: [clash], remaining: 5, endsOn: '2026-10-29' }));
  await toReview();
  expect(await screen.findByRole('button', { name: t.booking.changeSlot })).toBeTruthy();
  expect(screen.queryByRole('button', { name: t.booking.override })).toBeNull();
  expect(isDisabled(t.booking.courseChange.submit)).toBe(true);
  await press('button', t.booking.changeSlot);
  const monday = { name: t.enums.weekday['1'], checked: true };
  expect(await screen.findByRole('checkbox', monday)).toBeTruthy(); // the picks stay
  expect(sent(CHANGE)).toHaveLength(0);
});

test('a course with nothing left: the check’s refusal line, no save', async () => {
  mockApi.onWrite(() =>
    Promise.reject(new ApiError(409, { code: 'course_finished', message: 'x' })),
  );
  await toReview();
  expect(await screen.findByText(t.booking.error.course_finished)).toBeTruthy();
  expect(isDisabled(t.booking.courseChange.submit)).toBe(true);
});

test('a clash since the check: the save’s 409 shows the clash and the way back to the days', async () => {
  mockApi.onWrite(async ({ method: _m, path }) => {
    if (path === `${CHANGE}/check`) return { conflicts: [], remaining: 5, endsOn: '2026-10-29' };
    throw new ApiError(409, { code: 'conflict', message: 'x', conflicts: [clash] });
  });
  await toReview();
  await waitFor(() => expect(isDisabled(t.booking.courseChange.submit)).toBe(false));
  await press('button', t.booking.courseChange.submit);
  expect(await screen.findByRole('button', { name: t.booking.changeSlot })).toBeTruthy();
  expect(screen.queryByText(t.booking.courseChange.done)).toBeNull();
});
