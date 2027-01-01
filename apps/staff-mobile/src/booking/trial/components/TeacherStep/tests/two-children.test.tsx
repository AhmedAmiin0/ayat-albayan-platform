import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import type { BookingTeacherOption } from '@ab/schedule';
import { t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { BookTrialScreen } from '@/booking/screens/BookTrialScreen';
import { maryam, noAvailability } from '@/booking/testing/fixtures';
import { SAMI_ID } from '@/booking/testing/group';
import { addSami, duplicate, isStudentsRead, studentsAnswer } from '@/booking/testing/group-flow';
import { fakeBookingApi, seededClient, walkToConfirm } from '@/booking/testing/test-utils';
import { renderWithQuery } from '@/test/query';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({
  router: { back: jest.fn(), canGoBack: () => true, replace: jest.fn(), push: jest.fn() },
  useLocalSearchParams: () => ({ leadId: 'a1' }),
}));

const teacherPaths = () =>
  mockApi
    .reads()
    .map(({ path }) => path)
    .filter((path) => path.startsWith('/booking/teachers'));
const isSamis = (path: string) => path.includes(`studentId=${SAMI_ID}`);

/** `samis` answers for the second child, everybody for the first. */
function serve(samis: () => Promise<BookingTeacherOption[]>) {
  const api = fakeBookingApi();
  mockApi.onWrite(() => Promise.reject(duplicate));
  mockApi.onRead(({ path }) => {
    if (isStudentsRead(path)) return Promise.resolve(studentsAnswer());
    return isSamis(path) ? samis() : api.fetch(path);
  });
}

/** Books one child, adds a second to the lesson and goes back to the teachers. */
async function backWithTwo() {
  await renderWithQuery(<BookTrialScreen />, seededClient());
  await walkToConfirm();
  await fireEvent.press(screen.getByRole('button', { name: t.booking.submit }));
  await addSami();
  await fireEvent.press(screen.getByRole('button', { name: t.common.back }));
  await fireEvent.press(screen.getByRole('button', { name: t.common.back }));
}

beforeEach(() => mockApi.reset());

test('two children in one lesson: a list is asked for each, and only who fits both stands', async () => {
  serve(async () => [noAvailability]);
  await backWithTwo();
  expect(await screen.findByText(noAvailability.display_name_ar)).toBeTruthy();
  expect(screen.queryByText(maryam.display_name_ar)).toBeNull();
  expect([...new Set(teacherPaths())]).toEqual([
    '/booking/teachers?program=quran',
    `/booking/teachers?program=quran&studentId=${SAMI_ID}`,
  ]);
});

test('nobody stands there before the second child’s list has answered', async () => {
  serve(() => new Promise(() => undefined));
  await backWithTwo();
  await waitFor(() => expect(teacherPaths().filter(isSamis)).toHaveLength(1));
  expect(screen.getByText(t.common.loading)).toBeTruthy();
  expect(screen.queryByText(maryam.display_name_ar)).toBeNull();
});
