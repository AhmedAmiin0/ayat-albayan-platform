import { renderHook, waitFor } from '@testing-library/react-native';
import { createTestQueryClient, queryWrapper } from '@/test/query';
import { mockCall } from '@ab/testing/mock-call';
import { useMyStudents } from './students-queries';

const mockApi = mockCall();
mockApi.onRead(async () => ({ items: [] }));
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

test('her students list sits under /teachers/me/students, so a sent report or a move refreshes it', async () => {
  const client = createTestQueryClient();
  await renderHook(() => useMyStudents('subscribed'), { wrapper: queryWrapper(client) });
  await waitFor(() => expect(mockApi.reads()).toHaveLength(1));
  void client.invalidateQueries({ queryKey: ['teachers', 'me', 'students'], refetchType: 'none' });
  const [query] = client.getQueryCache().findAll({ queryKey: ['teachers', 'me', 'students'] });
  expect(query?.state.isInvalidated).toBe(true);
});
