import { screen, waitFor } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { BookingModeProvider } from '@/booking/shared/booking-mode';
import { maryam, noAvailability } from '@/booking/testing/fixtures';
import { courseView, STUDENT_ID } from '@/sales-course/testing/fixtures';
import { createTestQueryClient, renderWithQuery } from '@/test/query';
import { CourseTeacherStep } from './CourseTeacherStep';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

const SECOND_ID = 'cccccccc-cccc-4ccc-8ccc-dddddddddddd';
const paths = () => mockApi.reads().map(({ path }) => path);
const address = (root: string, id: string) =>
  `${root}/teachers?program=quran&gender=female&studentId=${id}`;
const step = (id: string, mode: 'admin' | 'sales' = 'sales') => (
  <BookingModeProvider value={mode}>
    <CourseTeacherStep student={{ ...courseView().student, id }} onPick={jest.fn()} />
  </BookingModeProvider>
);

beforeEach(() => mockApi.reset());

test.each([
  ['sales', '/sales/booking'],
  ['admin', '/booking'],
] as const)('%s: the list asked for is this student’s own (R-OPEN-01)', async (mode, root) => {
  mockApi.onRead(async () => [maryam]);
  await renderWithQuery(step(STUDENT_ID, mode));
  expect(await screen.findByText(maryam.display_name_ar)).toBeTruthy();
  expect(paths()).toEqual([address(root, STUDENT_ID)]);
});

test('a second student is asked for again, and the first one’s list does not stand in', async () => {
  const client = createTestQueryClient();
  mockApi.onRead(async () => [maryam, noAvailability]);
  const first = await renderWithQuery(step(STUDENT_ID), client);
  await screen.findByText(maryam.display_name_ar);
  await first.unmount();
  mockApi.clear();
  mockApi.onRead(() => new Promise(() => undefined));
  await renderWithQuery(step(SECOND_ID), client);
  await waitFor(() => expect(paths()).toEqual([address('/sales/booking', SECOND_ID)]));
  expect(screen.getByText(t.common.loading)).toBeTruthy();
  expect(screen.queryByText(maryam.display_name_ar)).toBeNull();
});
