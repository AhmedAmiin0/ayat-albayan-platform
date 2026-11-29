import { act, renderHook } from '@testing-library/react-native';
import { createTestQueryClient, queryWrapper } from '@/test/query';
import { paymentLink } from '@/sales-subscribe/testing/link-fixtures';
import { salesKeys } from '@/core/lib/keys';
import { useLinkForPackage } from './link-api';

const mockApiSend = jest.fn();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  apiSend: (...mockArgs: unknown[]) => mockApiSend(...mockArgs),
}));

const PKG = { id: 'sub1', studentId: 'stu1', price: 8, currency: 'OMR' };

test('a link for a package refreshes the link quote, the student file and the family money', async () => {
  mockApiSend.mockResolvedValue(paymentLink({ subscription_id: PKG.id }));
  const client = createTestQueryClient();
  const invalidate = jest.spyOn(client, 'invalidateQueries');
  const { result } = await renderHook(() => useLinkForPackage(), {
    wrapper: queryWrapper(client),
  });
  await act(() => result.current.mutateAsync(PKG));
  const keys = invalidate.mock.calls.map(([filter]) => filter?.queryKey);
  expect(keys).toContainEqual(salesKeys.links);
  expect(keys).toContainEqual(salesKeys.student('stu1'));
  expect(keys).toContainEqual(salesKeys.families);
  expect(salesKeys.linkQuote('stu1', {}).slice(0, salesKeys.links.length)).toEqual(salesKeys.links);
});
