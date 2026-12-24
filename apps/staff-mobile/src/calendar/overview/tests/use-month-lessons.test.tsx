import { parseResponse } from '@ab/client-core';
import { renderHook, waitFor } from '@testing-library/react-native';
import { createTestQueryClient, queryWrapper } from '@/test/query';
import { useMonthLessons } from '@/calendar/overview/use-overview';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall({ parse: parseResponse });
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

const MONTH = { from: '2026-09-25T21:00:00.000Z', to: '2026-11-06T21:00:00.000Z' };
const ANSWER = { ...MONTH, teachers: [], lessons: [] };

test('reads GET /lessons/month under the lessons key, so lesson changes refresh it', async () => {
  mockApi.onRead(() => ANSWER);
  const client = createTestQueryClient();
  const { result } = await renderHook(() => useMonthLessons(MONTH), {
    wrapper: queryWrapper(client),
  });
  await waitFor(() => expect(result.current.isSuccess).toBe(true));
  expect(mockApi.reads()).toContainEqual({
    method: 'GET',
    path: '/lessons/month?from=2026-09-25T21%3A00%3A00.000Z&to=2026-11-06T21%3A00%3A00.000Z',
  });
  expect(client.getQueryCache().findAll({ queryKey: ['lessons'] })).toHaveLength(1);
});

test('not read while another period is shown', async () => {
  mockApi.reset('read');
  const client = createTestQueryClient();
  await renderHook(() => useMonthLessons(MONTH, false), { wrapper: queryWrapper(client) });
  expect(mockApi.reads()).toEqual([]);
});
