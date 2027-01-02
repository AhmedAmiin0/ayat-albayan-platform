import { act, renderHook, waitFor } from '@testing-library/react-native';
import type { PaymentView, StudentBalanceView } from '@ab/money';
import { mockCall } from '@ab/testing/mock-call';
import { balanceOf, page, payment, STUDENT, SUB_ID, subscription } from '@/payments/fixtures';
import { balanceKey } from '@/payments/hooks/queries';
import type { PaymentInput } from '@/payments/lib/optimistic';
import { createTestQueryClient, queryWrapper } from '@/test/query';
import { useRecordPayment } from '@/payments/hooks/record-payment';

// What the cached balance and list show around a payment that is sent a second time.
const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

const listKey = ['payments', 'list', { studentId: 's1', pageSize: 5 }];
const input: PaymentInput = {
  subscriptionId: SUB_ID,
  student: STUDENT,
  amount: 40,
  currency: 'SAR',
  method: 'wallet',
  paidAt: '2026-10-01T10:00:00.000Z',
  receipt: null,
};
const balance = (paid: number) => balanceOf(subscription({ paid }));

/** 40 is booked and its answer lost; `counted`: the balance and the list have been read since. */
async function lost({ counted }: { counted: boolean }) {
  const client = createTestQueryClient();
  client.setQueryData(balanceKey('s1'), balance(0));
  client.setQueryData(listKey, page<PaymentView>([]));
  const { result, rerender } = await renderHook(
    ({ paid }: { paid: number }) =>
      useRecordPayment({ studentId: 's1', sub: subscription({ paid }), typed: 40 }),
    { initialProps: { paid: 0 }, wrapper: queryWrapper(client) },
  );
  mockApi.onWrite(() => Promise.reject(new TypeError('Network request failed')));
  await act(async () => result.current.send(input));
  await waitFor(() => expect(result.current.error).not.toBeNull());
  if (counted) {
    client.setQueryData(balanceKey('s1'), balance(40));
    client.setQueryData(listKey, page([payment({ amount: 40 })]));
    await rerender({ paid: 40 });
  }
  const wire = Promise.withResolvers<PaymentView>();
  mockApi.onWrite(() => wire.promise);
  const shown = () => ({
    paid: client.getQueryData<StudentBalanceView>(balanceKey('s1'))?.current?.paid,
    rows: client.getQueryData<ReturnType<typeof page>>(listKey)?.items.length,
  });
  const send = (amount: number) => act(async () => result.current.send({ ...input, amount }));
  const answer = (amount: number) => act(async () => wire.resolve(payment({ amount })));
  return { form: result, shown, send, answer };
}

beforeEach(() => mockApi.reset());

test('sent again once the server counts it: its amount is not shown as paid twice', async () => {
  const { form, shown, send, answer } = await lost({ counted: true });
  await send(40);
  expect(shown()).toEqual({ paid: 40, rows: 1 });
  await answer(40);
  await waitFor(() => expect(form.current.finished).toBe(true));
  expect(shown()).toEqual({ paid: 40, rows: 1 });
});

test('an earlier try with another amount is booked: the amount entered now is not shown', async () => {
  const { form, shown, send, answer } = await lost({ counted: true });
  await send(60);
  await answer(40);
  await waitFor(() => expect(form.current.earlier?.amount).toBe(40));
  expect(shown()).toEqual({ paid: 40, rows: 1 });
});

test('booked otherwise before any read counted it: the amount entered now is taken off again', async () => {
  const { form, shown, send, answer } = await lost({ counted: false });
  await send(60);
  expect(shown()).toEqual({ paid: 60, rows: 1 });
  await answer(40);
  await waitFor(() => expect(form.current.earlier?.amount).toBe(40));
  expect(shown()).toEqual({ paid: 0, rows: 0 });
});
