import { act, renderHook } from '@testing-library/react-native';

import { createTestQueryClient, queryWrapper } from '@/test/query';
import { CHILD, saved } from './fixtures';
import { useCreateSubscription, type SubscribeInput } from './use-subscribe';
import { bySend, mockCall } from '@ab/testing/mock-call';

const mockApiSend = jest.fn();
const mockApi = mockCall();
mockApi.onWrite(bySend((...mockArgs: unknown[]) => mockApiSend(...mockArgs)));
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

const input: SubscribeInput = {
  studentId: CHILD,
  pricing: { duration: 45, discount: 0, tier: 'standard' },
  startsOn: '2026-10-03',
};
const keyOf = (call: number) =>
  (mockApiSend.mock.calls[call]?.[2] as { clientRequestId: string }).clientRequestId;

const setup = () =>
  renderHook(() => useCreateSubscription(), { wrapper: queryWrapper(createTestQueryClient()) });

beforeEach(() => jest.clearAllMocks());

test('a double tap joins the save in flight: one POST /subscriptions with a key', async () => {
  mockApiSend.mockResolvedValue(saved('new-sub'));
  const { result } = await setup();
  const both = await act(() =>
    Promise.all([result.current.mutateAsync(input), result.current.mutateAsync(input)]),
  );
  expect(both.map((s) => s.id)).toEqual(['new-sub', 'new-sub']);
  expect(mockApiSend).toHaveBeenCalledTimes(1);
  expect(mockApiSend).toHaveBeenCalledWith('POST', '/subscriptions', {
    ...input,
    notes: null,
    clientRequestId: keyOf(0),
  });
  expect(keyOf(0)).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4/);
});

test('a retry after a 502 (the row may exist) re-sends the same key, so the API replays the first package', async () => {
  mockApiSend.mockRejectedValueOnce(new Error('502')).mockResolvedValueOnce(saved('new-sub'));
  const { result } = await setup();
  await act(() => result.current.mutateAsync(input).catch(() => undefined));
  const retried = await act(() => result.current.mutateAsync(input));
  expect(retried.id).toBe('new-sub');
  expect(keyOf(1)).toBe(keyOf(0));
});

test('a changed day on the same screen keeps the key: one package per open screen', async () => {
  mockApiSend.mockRejectedValueOnce(new Error('502')).mockResolvedValueOnce(saved('new-sub'));
  const { result } = await setup();
  await act(() => result.current.mutateAsync(input).catch(() => undefined));
  await act(() => result.current.mutateAsync({ ...input, startsOn: '2026-10-04' }));
  expect(keyOf(1)).toBe(keyOf(0));
});

test('a saved package makes the packages and receivables lists stale', async () => {
  mockApiSend.mockResolvedValue(saved('new-sub'));
  const client = createTestQueryClient();
  const lists = [['subscriptions', 'list', { page: 1 }], ['receivables']];
  lists.forEach((key) => client.setQueryData(key, { items: [] }));
  const { result } = await renderHook(() => useCreateSubscription(), {
    wrapper: queryWrapper(client),
  });
  await act(() => result.current.mutateAsync(input));
  lists.forEach((key) => expect(client.getQueryState(key)?.isInvalidated).toBe(true));
});

test('a lost answer, then a sibling or another price: a new key, never the first package', async () => {
  mockApiSend.mockRejectedValueOnce(new Error('timeout')).mockResolvedValue(saved('new-sub'));
  const { result } = await setup();
  await act(() => result.current.mutateAsync(input).catch(() => undefined));
  await act(() => result.current.mutateAsync({ ...input, studentId: 'sibling' }));
  const longer = { ...input.pricing, duration: 60 as const };
  await act(() => result.current.mutateAsync({ ...input, pricing: longer }));
  expect(new Set([keyOf(0), keyOf(1), keyOf(2)]).size).toBe(3);
});
