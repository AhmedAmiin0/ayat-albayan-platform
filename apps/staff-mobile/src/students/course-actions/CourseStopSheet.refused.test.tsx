import { fireEvent, screen } from '@testing-library/react-native';
import { ApiError, t } from '@ab/mobile-kit';
import { byPath, mockCall } from '@ab/testing/mock-call';
import { renderWithQuery } from '@/test/query';
import { CourseActionsSection } from './CourseActionsSection';
import { serve, SUB } from './fixtures';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));

const s = t.courseActions.stop;
const openSheet = async () => {
  await renderWithQuery(<CourseActionsSection studentId="s1" subscriptionId={SUB} />);
  await fireEvent.press(await screen.findByRole('button', { name: s.action }));
  await screen.findByRole('header', { name: s.title });
};

test.each([
  [
    'names who to take off first',
    { student: 'ليان', startsAt: '2026-11-04T14:00:00.000Z' },
    /ليان/,
  ],
  ['without a name: shared, or into the next package', {}, /عدّلها من الجدول أولًا/],
])('a refused stop %s', async (_, tie, line) => {
  const read = serve();
  mockApi.onRead(
    byPath(async (path) => {
      if (!path.includes('/course-stop')) return read(path);
      throw new ApiError(409, { code: 'course_unattributed', ...tie });
    }),
  );
  await openSheet();
  expect(await screen.findByText(line)).toBeTruthy();
});
