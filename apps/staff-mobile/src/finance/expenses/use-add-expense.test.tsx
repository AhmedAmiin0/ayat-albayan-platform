import { act, renderHook } from '@testing-library/react-native';
import { createTestQueryClient, queryWrapper } from '@/test/query';
import { EXPENSE } from '@/finance/shared/fixtures';
import { mockCall } from '@ab/testing/mock-call';
import { emptyExpense } from './expense-draft';
import { useAddExpense } from './use-add-expense';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

const draft = { ...emptyExpense(), category: 'rent', amountText: '120' };
const keys = () =>
  mockApi.writes().map((w) => (w.body as { clientRequestId?: string }).clientRequestId);

test('a save whose answer was lost, then a retry: the same key, so one expense is recorded', async () => {
  let answers = 0;
  mockApi.onWrite(() => (answers++ === 0 ? Promise.reject(new Error('timeout')) : EXPENSE(1)));
  const { result } = await renderHook(() => useAddExpense(), {
    wrapper: queryWrapper(createTestQueryClient()),
  });
  await act(() => result.current.mutateAsync(draft).catch(() => undefined));
  await act(() => result.current.mutateAsync(draft));
  await act(() => result.current.mutateAsync({ ...draft, amountText: '50' }));
  const [first, retry, next] = keys();
  expect(first).toMatch(/^[0-9a-f]{8}-/);
  expect(retry).toBe(first);
  expect(next).not.toBe(first);
});

test('a lost answer, then a corrected amount: a new key, never the first expense replayed', async () => {
  mockApi.reset('write');
  mockApi.onWrite(() => Promise.reject(new Error('timeout')));
  const { result } = await renderHook(() => useAddExpense(), {
    wrapper: queryWrapper(createTestQueryClient()),
  });
  await act(() => result.current.mutateAsync(draft).catch(() => undefined));
  await act(() =>
    result.current.mutateAsync({ ...draft, amountText: '50' }).catch(() => undefined),
  );
  const [first, corrected] = keys();
  expect(corrected).not.toBe(first);
});
