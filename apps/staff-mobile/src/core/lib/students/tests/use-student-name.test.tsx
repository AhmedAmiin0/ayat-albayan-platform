import { studentProfileFixture } from '@ab/shared/testing';
import { renderHook, waitFor } from '@testing-library/react-native';
import { createTestQueryClient, queryWrapper } from '@/test/query';
import { useStudentName } from '@/core/lib/students';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall({ strict: true });
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

beforeEach(() => mockApi.reset('read'));

const mount = (enabled: boolean) =>
  renderHook(() => useStudentName('s1', enabled), {
    wrapper: queryWrapper(createTestQueryClient()),
  });

test('enabled: answers the name from GET /students/:id', async () => {
  mockApi.onRead(() => studentProfileFixture({ id: 's1', name: 'سارة' }));
  const hook = await mount(true);
  await waitFor(() => expect(hook.result.current).toBe('سارة'));
  expect(mockApi.reads()).toContainEqual({ method: 'GET', path: '/students/s1' });
});

test('disabled: reads nothing and has no name', async () => {
  const hook = await mount(false);
  expect(hook.result.current).toBeUndefined();
  expect(mockApi.reads()).toEqual([]);
});
