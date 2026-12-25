import type { SalesMoneySubscriptionView, SalesPaymentView } from '@ab/shared';
import { useQueryClient } from '@tanstack/react-query';
import { paidAtFor } from '@/features/finance/payments';
import {
  type Bind,
  recordSalesPayment,
  refreshAfterSalesWrite,
} from '@/features/sales/sales-money/api';
import { useFollowedSave } from '@/features/sales/sales-money/followed-save';
import { bookedEarlier, isOtherAmount, packageNow } from './package-now';
import type { TransferInput } from './transfer.types';
import { useReceiptPaths } from './use-receipt-paths';

interface SalesPaymentOptions {
  /** The package picked; empty while none is. */
  subscriptionId: string;
  /** The same package as the family lists it now, while it does. */
  listed: SalesMoneySubscriptionView | undefined;
  bind: Bind;
  onSaved: (payment: SalesPaymentView) => void;
}

/** R-ASST-04: one payment of the package, in its own currency; told once it is booked as sent. */
export function useSalesPayment({ subscriptionId, listed, bind, onSaved }: SalesPaymentOptions) {
  const client = useQueryClient();
  const receiptPaths = useReceiptPaths(bind);
  const save = useFollowedSave<TransferInput, SalesPaymentView>({
    target: `sales-payment ${subscriptionId}`,
    standing: (last) => packageNow(listed, last)?.paid ?? 0,
    makeId: () => crypto.randomUUID(),
    save: async ({ sub, amount, form, attachments }, clientRequestId) =>
      recordSalesPayment({
        subscriptionId: sub.id,
        amount,
        currency: sub.currency,
        paidAt: paidAtFor(form.day),
        attachments: await receiptPaths(attachments, { subscriptionId: sub.id, clientRequestId }),
        note: form.note.trim() || null,
        clientRequestId,
        ...bind,
      }),
    effects: { onSettled: () => void refreshAfterSalesWrite(client) },
    onAnswer: (payment, input) => {
      if (!isOtherAmount(input, payment)) onSaved(payment);
    },
  });
  return {
    ...save,
    sub: packageNow(listed, save.last),
    earlier: bookedEarlier(save.last),
  };
}
