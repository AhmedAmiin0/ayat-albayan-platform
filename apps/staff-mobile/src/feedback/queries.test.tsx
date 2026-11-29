import { renderHook, waitFor } from '@testing-library/react-native';
import { createTestQueryClient, queryWrapper } from '@/test/query';
import { answered, page } from './fixtures';
import { useFeedbackList, useMyFeedback } from './queries';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall({ strict: true });
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

beforeEach(() => mockApi.reset('read'));

const wrapper = () => ({ wrapper: queryWrapper(createTestQueryClient()) });
const average = { avg_rating: 4.5, n: 12, recommend_yes_pct: 83.3 };

test('the admin list reads its first page from the feedback list route', async () => {
  mockApi.onRead(() => page([answered]));
  const { result } = await renderHook(() => useFeedbackList(), wrapper());
  await waitFor(() => expect(result.current.isSuccess).toBe(true));
  expect(mockApi.reads()).toContainEqual({ method: 'GET', path: '/feedback?page=1&pageSize=25' });
  expect(result.current.items.map((row) => row.id)).toEqual(['f-1']);
  expect(result.current.total).toBe(1);
});

test('an admin list answer without its page fields is refused, not shown', async () => {
  mockApi.onRead(() => ({ items: [answered] }));
  // The list re-renders only for the fields a render reads, so the render reads isError.
  const { result } = await renderHook(() => {
    const list = useFeedbackList();
    return { isError: list.isError, items: list.items };
  }, wrapper());
  await waitFor(() => expect(result.current.isError).toBe(true));
  expect(result.current.items).toEqual([]);
});

test('my feedback reads the teacher route with its average', async () => {
  mockApi.onRead(() => ({ ...page([answered]), average }));
  const { result } = await renderHook(() => useMyFeedback(), wrapper());
  await waitFor(() => expect(result.current.isSuccess).toBe(true));
  expect(mockApi.reads()).toContainEqual({ method: 'GET', path: '/teachers/me/feedback' });
  expect(result.current.data?.average).toEqual(average);
});

test('a teacher answer with a broken average is refused', async () => {
  mockApi.onRead(() => ({ ...page([]), average: { avg_rating: 'high' } }));
  const { result } = await renderHook(() => useMyFeedback(), wrapper());
  await waitFor(() => expect(result.current.isError).toBe(true));
});
