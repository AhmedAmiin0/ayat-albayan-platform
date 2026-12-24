import { screen } from '@testing-library/react-native';
import { ApiError, t } from '@ab/mobile-kit';
import { freshQueryClient, renderWithQuery } from '@ab/mobile-kit/testing';
import { mockCall } from '@ab/testing/mock-call';
import { lessonPage, SARA } from '@/recordings/recordings.fixtures';
import { LessonScreen } from '@/recordings/LessonScreen';

jest.mock('expo-router', () => ({
  router: { back: jest.fn(), push: jest.fn() },
  useLocalSearchParams: () => ({ id: 'L1', student: 's1' }),
}));
const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

const TARGET = '/portal/lessons/L1/join-target';
const reads: Record<string, unknown> = {
  '/auth/me': { id: 'g1', role: 'guardian', permissions: ['self.portal'] },
  '/portal/me': { kind: 'guardian', students: [SARA], renew_url: null },
  '/portal/students/s1/lessons/L1/files': lessonPage(),
};
const open = {
  lesson_id: 'L1',
  student_id: 's1',
  tz: 'Africa/Cairo',
  state: 'open',
  starts_at: '2026-11-15T17:00:00.000Z',
  ends_at: '2026-11-15T17:45:00.000Z',
  opens_at: '2026-11-15T16:45:00.000Z',
  url: 'https://meet.google.com/abc-defg-hij',
  server_now: '2026-11-15T16:50:00.000Z',
};

beforeEach(() => mockApi.reset());

test('a live lesson opened from a notification offers the join button', async () => {
  mockApi.onRead(async ({ path }) => (path === TARGET ? open : reads[path]));
  await renderWithQuery(<LessonScreen />, freshQueryClient());
  expect(await screen.findByRole('button', { name: t.portal.join })).toBeTruthy();
  expect(await screen.findByText('صفحة الواجب')).toBeTruthy();
});

test('not this login’s lesson (404): the page shows as before, with no way in', async () => {
  const missing = () => Promise.reject(new ApiError(404, { code: 'not_found' }));
  mockApi.onRead(async ({ path }) => (path === TARGET ? missing() : reads[path]));
  await renderWithQuery(<LessonScreen />, freshQueryClient());
  expect(await screen.findByText('صفحة الواجب')).toBeTruthy();
  expect(screen.queryByRole('button', { name: t.portal.join })).toBeNull();
  expect(screen.queryByText(t.portal.noWayIn)).toBeNull();
});

test('no report sent yet (404 lesson_not_found): the way in, with no error or dead retry', async () => {
  const notYet = () => Promise.reject(new ApiError(404, { code: 'lesson_not_found' }));
  const answers: Record<string, () => unknown> = {
    [TARGET]: () => open,
    '/portal/students/s1/lessons/L1/files': notYet,
  };
  mockApi.onRead(async ({ path }) => (answers[path] ?? (() => reads[path]))());
  await renderWithQuery(<LessonScreen />, freshQueryClient());
  expect(await screen.findByRole('button', { name: t.portal.join })).toBeTruthy();
  expect(screen.queryByRole('button', { name: t.mobile.retry })).toBeNull();
});
