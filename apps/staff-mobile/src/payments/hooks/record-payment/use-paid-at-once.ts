import { bookedOtherwise, type MoneySaveEffects } from '@ab/client-core';
import type { Page } from '@ab/core';
import type { PaymentView, StudentBalanceView } from '@ab/money';
import { useQueryClient, type Query, type QueryClient, type QueryKey } from '@tanstack/react-query';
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
import { sentPaymentOf } from './sent-payments';

const listParams = z.object({ studentId: z.string() });

/** Cached GET /payments lists of this student (their params carry its studentId). */
const studentLists = (studentId: string) => ({
  queryKey: paymentKeys.lists,
  predicate: ({ queryKey }: Query) =>
    listParams.safeParse(queryKey[2]).data?.studentId === studentId,
});

interface Press {
  clientRequestId: string;
  standing: string | number;
}

/** A payment sent again after its sum moved: what is shown as paid holds it already. */
function countedBefore(client: QueryClient, { clientRequestId, standing }: Press): boolean {
  const sent = client.getMutationCache().getAll().flatMap(sentPaymentOf);
  const first = sent.find((payment) => payment.clientRequestId === clientRequestId);
  return first !== undefined && first.standing !== standing;
}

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
      if (!countedBefore(client, mark)) show(input);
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
      void client.invalidateQueries({ queryKey: studentKeys.one(studentId) });
      // What the package still owes: the packages and receivables lists in the other tab.
      for (const queryKey of [[...pathKey('/subscriptions'), 'list'], pathKey('/receivables')])
        void client.invalidateQueries({ queryKey });
    },
  };
}
