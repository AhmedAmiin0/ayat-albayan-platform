import { act, renderHook } from '@testing-library/react-native';
import { createTestQueryClient, queryWrapper } from '@/test/query';
import { paymentLink } from '@/sales-subscribe/testing/link-fixtures';
import { salesKeys, studentKeys } from '@/core/lib/keys';
import { useCreateLink, useLinkForPackage } from './link-api';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

const PKG = { id: 'sub1', studentId: 'stu1', price: 8, currency: 'OMR' };

test('a link for a package refreshes the link quote, the student file and the family money', async () => {
  mockApi.onWrite(() => paymentLink({ subscription_id: PKG.id }));
  const client = createTestQueryClient();
  const invalidate = jest.spyOn(client, 'invalidateQueries');
  const { result } = await renderHook(() => useLinkForPackage(), {
    wrapper: queryWrapper(client),
  });
  await act(() => result.current.mutateAsync(PKG));
  const keys = invalidate.mock.calls.map(([filter]) => filter?.queryKey);
  expect(keys).toContainEqual(salesKeys.links);
  expect(keys).toContainEqual(salesKeys.student('stu1'));
  expect(keys).toContainEqual(studentKeys.one('stu1'));
  expect(keys).toContainEqual(salesKeys.families);
  expect(salesKeys.linkQuote('stu1', {}).slice(0, salesKeys.links.length)).toEqual(salesKeys.links);
});

test('a new-package link after a lost answer, for a sibling: a new key, never her link', async () => {
  mockApi.onWrite(() => Promise.reject(new Error('timeout')));
  const { result } = await renderHook(() => useCreateLink(), {
    wrapper: queryWrapper(createTestQueryClient()),
  });
  const pricing = { duration: 45, discount: 0, tier: 'standard' } as const;
  const send = (studentId: string) =>
    act(() =>
      result.current
        .mutateAsync({ studentId, pricing, amount: 100, currency: 'SAR' })
        .catch(() => undefined),
    );
  await send('child-a');
  await send('child-a');
  await send('child-b');
  const [first, retry, sibling] = mockApi
    .writes()
    .slice(-3)
    .map((w) => (w.body as { clientRequestId: string }).clientRequestId);
  expect(retry).toBe(first);
  expect(sibling).not.toBe(first);
});
