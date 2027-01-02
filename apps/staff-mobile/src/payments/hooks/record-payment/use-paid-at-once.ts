import { bookedOtherwise } from '@ab/client-core';
import type { MoneySaveEffects } from '@ab/client-core/money-save';
import type { Page } from '@ab/core';
import type { PaymentView, StudentBalanceView } from '@ab/money';
import { useQueryClient, type Query, type QueryKey } from '@tanstack/react-query';
import { z } from 'zod';
import { pathKey } from '@ab/mobile-kit';
import { paymentKeys, studentKeys } from '@/core/lib/keys';
import { balanceKey } from '@/payments/hooks/queries';
import {
  pendingPayment,
  withPaid,
  withPayment,
  type PaymentInput,
} from '@/payments/lib/optimistic';

const listParams = z.object({ studentId: z.string() });

/** Cached GET /payments lists of this student (their params carry its studentId). */
const studentLists = (studentId: string) => ({
  queryKey: paymentKeys.lists,
  predicate: ({ queryKey }: Query) =>
    listParams.safeParse(queryKey[2]).data?.studentId === studentId,
});

interface Shown {
  snapshot: [QueryKey, unknown][];
}

/** R-MOB-03: the lists and the balance show a payment at once, until the server has answered. */
export function usePaidAtOnce(
  studentId: string,
): MoneySaveEffects<PaymentInput, PaymentView, Shown> {
  const client = useQueryClient();
  const lists = studentLists(studentId);
  const balance = { queryKey: balanceKey(studentId) };
  const paidNow = ({ subscriptionId }: PaymentInput) =>
    client
      .getQueryData<StudentBalanceView>(balance.queryKey)
      ?.packages.find(({ id }) => id === subscriptionId)?.paid;
  const show = (input: PaymentInput) => {
    const row = pendingPayment(input);
    client.setQueriesData<Page<PaymentView>>(lists, (page) => withPayment(page, row));
    client.setQueryData<StudentBalanceView>(balance.queryKey, (b) => withPaid(b, input));
  };
  const rollBack = (shown?: Shown) =>
    shown?.snapshot.forEach(([key, data]) => client.setQueryData(key, data));

  return {
    onMutate: async ({ input, mark }) => {
      await Promise.all([client.cancelQueries(lists), client.cancelQueries(balance)]);
      const snapshot = [...client.getQueriesData(lists), ...client.getQueriesData(balance)];
      // Sent again after its sum moved: what is shown as paid counts it already.
      if (paidNow(input) === mark.standing) show(input);
      return { snapshot };
    },
    // An earlier try with another amount was booked: the amount shown is not.
    onSuccess: (payment, { input }, shown) => {
      if (bookedOtherwise(input, payment)) rollBack(shown);
    },
    onError: (_error, _sent, shown) => rollBack(shown),
    // Not awaited: the form closes as soon as the API answers; the pending row stands until then.
    onSettled: () => {
      void client.invalidateQueries({ queryKey: paymentKeys.all });
      // Also with no form open: a read begun before the booking would answer the old sum later.
      void client.invalidateQueries({ queryKey: studentKeys.one(studentId), refetchType: 'all' });
      // What the package still owes: the packages and receivables lists in the other tab.
      for (const queryKey of [[...pathKey('/subscriptions'), 'list'], pathKey('/receivables')])
        void client.invalidateQueries({ queryKey });
    },
  };
}
