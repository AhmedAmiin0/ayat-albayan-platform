import { act, renderHook } from '@testing-library/react-native';
import { createTestQueryClient, queryWrapper } from '@/test/query';
import { mockCall } from '@ab/testing/mock-call';
import { useSalesCreateSubscription } from './use-sales-subscribe';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

const pricing = { duration: 45, discount: 0, tier: 'standard' } as const;
const keys = () =>
  mockApi.writes().map((w) => (w.body as { clientRequestId: string }).clientRequestId);

test('a lost answer for one child, then a save for a sibling: a new key, never her package', async () => {
  mockApi.onWrite(() => Promise.reject(new Error('timeout')));
  const { result } = await renderHook(() => useSalesCreateSubscription('+10000000000'), {
    wrapper: queryWrapper(createTestQueryClient()),
  });
  const save = (studentId: string) =>
    act(() => result.current.mutateAsync({ studentId, pricing }).catch(() => undefined));
  await save('child-a');
  await save('child-a');
  await save('child-b');
  const [first, retry, sibling] = keys();
  expect(retry).toBe(first);
  expect(sibling).not.toBe(first);
});
