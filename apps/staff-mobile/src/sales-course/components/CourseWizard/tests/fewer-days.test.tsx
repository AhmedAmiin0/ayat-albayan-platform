import { counted } from '@ab/core';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { booked, maryam } from '@/booking/testing/fixtures';
import { t } from '@ab/mobile-kit';
import { localDay } from '@/core/lib/money/format';
import { renderWithQuery } from '@/test/query';
import {
  fakeCourseApi,
  isDisabled,
  pickLesson,
  press,
} from '@/sales-course/testing/course-test-utils';
import { CourseScreen } from '@/sales-course/screens/CourseScreen';
import { courseView, SUB_ID } from '@/sales-course/testing/fixtures';
import { fakeNow } from '@/test/fake-now';
import { byPath, mockCall } from '@ab/testing/mock-call';

// A custom count of 8 lessons (two days a week) booked on Saturday only: the same 8 lessons run
// over 8 weeks instead of 4.
const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({
  router: { back: jest.fn(), canGoBack: () => true, replace: jest.fn(), push: jest.fn() },
  useLocalSearchParams: () => ({ studentId: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc' }),
}));

const SAT_10 = '2026-10-10T07:00:00.000Z';
const subscription = {
  id: SUB_ID,
  package: null,
  duration: 45 as const,
  lessons_total: 8,
  starts_on: '2026-10-04',
};
const sent = (path: string) =>
  mockApi
    .writes()
    .map((r): [string, unknown] => [r.path, r.body])
    .filter((c) => c[0] === path);
const removeRow = (n: number) => t.lessonTimes.removeRow.replace('{n}', String(n));

beforeEach(() => {
  fakeNow(new Date('2026-10-02T06:00:00Z'));
  jest.clearAllMocks();
  mockApi.clear();
  mockApi.onRead(byPath(fakeCourseApi(courseView({ subscription, perWeek: 2 })).fetch));
  mockApi.onWrite(async ({ path }) =>
    path === '/sales/booking/check' ? { conflicts: [] } : booked(SAT_10),
  );
});
afterEach(() => jest.useRealTimers());

test('a day is removed down to one and added back up to the plan’s two, never more', async () => {
  await renderWithQuery(<CourseScreen />);
  await fireEvent.press(await screen.findByText(maryam.display_name_ar));
  await screen.findByTestId('lesson-date-1');
  expect(screen.queryByRole('button', { name: t.lessonTimes.addDay })).toBeNull();
  await press('button', removeRow(2));
  expect(screen.queryByTestId('lesson-date-1')).toBeNull();
  expect(screen.queryByRole('button', { name: removeRow(1) })).toBeNull();
  await press('button', t.lessonTimes.addDay);
  expect(await screen.findByTestId('lesson-date-1')).toBeTruthy();
  expect(screen.queryByRole('button', { name: t.lessonTimes.addDay })).toBeNull();
});

test('Saturday only at 10:00: the review notes the fewer days, ends on the 8th week, and books', async () => {
  await renderWithQuery(<CourseScreen />);
  await fireEvent.press(await screen.findByText(maryam.display_name_ar));
  await press('button', removeRow(2));
  await pickLesson(0, { date: '2026-10-10', time: '10:00' });
  await press('button', t.booking.next);
  const ends = counted(t.booking.courseEnds, 8).replace('{date}', localDay('2026-11-28'));
  expect(await screen.findByText(ends)).toBeTruthy();
  expect(screen.getByText(t.booking.fewerDaysNote)).toBeTruthy();
  await waitFor(() => expect(isDisabled(t.booking.submit)).toBe(false));
  await press('button', t.booking.submit);
  expect(await screen.findByText(t.booking.booked)).toBeTruthy();
  expect(sent('/sales/booking')[0]?.[1]).toMatchObject({
    byday: [6],
    startTimeLocal: '10:00',
    startsOn: '2026-10-10',
  });
});
