import { renderHook, waitFor } from '@testing-library/react-native';
import { createTestQueryClient, queryWrapper } from '@/test/query';
import { NO_FILTERS, useStatusCounts, useTeacherOptions } from '@/core/lib/students';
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

const wrapper = () => ({ wrapper: queryWrapper(createTestQueryClient()) });
const paths = () => mockApi.reads().map((r) => r.path.split('?')[0]);

test('the pill counts read GET /students/status-counts', async () => {
  const { result } = await renderHook(() => useStatusCounts(NO_FILTERS), wrapper());
  await waitFor(() => expect(result.current.isFetched).toBe(true));
  expect(paths()).toContain('/students/status-counts');
});

test('the teacher options wait until the panel opens', async () => {
  const { result } = await renderHook(() => useTeacherOptions(false), wrapper());
  expect(result.current.fetchStatus).toBe('idle');
  expect(mockApi.reads()).toEqual([]);
});
