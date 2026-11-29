import { paymentCalls, salesPaymentCalls } from '@ab/client-core';
import { useMutation, useQueryClient, type QueryKey } from '@tanstack/react-query';
import { pathKey, call } from '@ab/mobile-kit';

const payments = paymentCalls(call);
const salesPayments = salesPaymentCalls(call);

/** The amount edit the sheet runs: the new amount in, nothing back (the lists refetch). */
export type AmountEditMutation = ReturnType<typeof useAmountEdit>;

/** One PATCH, then every list or balance that shows the payment, its package or its money. */
function useAmountEdit(send: (amount: number) => Promise<unknown>, stale: readonly QueryKey[]) {
  const client = useQueryClient();
  return useMutation({
    mutationKey: ['payments', 'edit-amount'],
    mutationFn: send,
    onSuccess: () => {
      for (const queryKey of stale) void client.invalidateQueries({ queryKey });
    },
  });
}

/** Patches the amount only; payments, package paid state, receivables and balance refetch. */
export function useAdminAmountEdit(payment: { id: string; student: { id: string } }) {
  return useAmountEdit(
    async (amount) => {
      await payments.update(payment.id, { amount });
    },
    [
      pathKey('/payments'),
      pathKey('/subscriptions'),
      pathKey('/receivables'),
      ['students', payment.student.id],
    ],
  );
}

/**
 * Hers (subscriptions.edit_terms): PATCH /sales/payments/:id/amount { amount }. Her payments, her
 * earnings (the commission follows) and the family's open packages refetch.
 */
export function useSalesAmountEdit(paymentId: string) {
  return useAmountEdit(
    (amount) => salesPayments.editAmount({ paymentId, amount }),
    [
      pathKey('/sales/me'),
      pathKey('/sales/money'),
      pathKey('/sales/students'),
      pathKey('/sales/subscriptions'),
    ],
  );
}
