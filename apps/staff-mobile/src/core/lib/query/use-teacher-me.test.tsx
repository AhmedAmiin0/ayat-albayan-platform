import { renderHook, waitFor } from '@testing-library/react-native';
import { createTestQueryClient, queryWrapper } from '@/test/query';
import { useTeacherMe } from './use-teacher-me';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

beforeEach(() => {
  mockApi.reset('read');
  mockApi.onRead(() => ({}));
});

test('reads GET /teachers/me once enabled', async () => {
  const wrapper = queryWrapper(createTestQueryClient());
  const { result } = await renderHook(() => useTeacherMe(), { wrapper });
  await waitFor(() => expect(result.current.isFetched).toBe(true));
  expect(mockApi.reads()).toContainEqual(expect.objectContaining({ path: '/teachers/me' }));
});

test('a disabled read asks nothing', async () => {
  const wrapper = queryWrapper(createTestQueryClient());
  const { result } = await renderHook(() => useTeacherMe(false), { wrapper });
  expect(result.current.fetchStatus).toBe('idle');
  expect(mockApi.reads()).toEqual([]);
});
