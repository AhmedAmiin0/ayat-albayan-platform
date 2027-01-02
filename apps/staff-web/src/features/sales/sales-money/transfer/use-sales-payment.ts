import { sentOtherwise } from '@ab/client-core';
import { useMoneySave } from '@ab/client-core/money-save';
import type {
  SalesMoneySubscriptionView,
  SalesPaymentRecorded,
  SalesPaymentView,
} from '@ab/shared';
import { useQueryClient } from '@tanstack/react-query';
import { paidAtFor } from '@/features/finance/payments';
import {
  type Bind,
  recordSalesPayment,
  refreshAfterSalesWrite,
} from '@/features/sales/sales-money/api';
import { isBookedAsSent, packageNow } from './package-now';
import type { TransferInput } from './transfer.types';
import { useReceiptPaths } from './use-receipt-paths';

interface SalesPaymentOptions {
  /** The package picked; empty while none is. */
  subscriptionId: string;
  /** The same package as the family lists it now, while it does. */
  listed: SalesMoneySubscriptionView | undefined;
  /** That list was read after all that the app knows to have happened. */
  current: boolean;
  bind: Bind;
  onSaved: (payment: SalesPaymentView) => void;
  /** An earlier transfer was booked in place of this one. */
  onEarlier: () => void;
}

/** What a transfer is recorded on: a package. */
export const transferTarget = (subscriptionId: string): string => `sales-payment ${subscriptionId}`;

const entryOf = ({ amount, sub, form }: TransferInput) => ({
  amount,
  currency: sub.currency,
  paidAt: paidAtFor(form.day),
});

/** R-ASST-04: one payment of the package, in its own currency; told once it is booked as sent. */
export function useSalesPayment(options: SalesPaymentOptions) {
  const { subscriptionId, listed, current, bind, onSaved, onEarlier } = options;
  const client = useQueryClient();
  const receiptPaths = useReceiptPaths(bind);
  const save = useMoneySave<TransferInput, SalesPaymentRecorded>({
    target: transferTarget(subscriptionId),
    standing: (last) => packageNow(listed, last, current)?.paid ?? 0,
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
    replayed: ({ replayed }) => replayed,
    fits: (payment, { input, bookedBy }) =>
      isBookedAsSent(payment, input) && !sentOtherwise(entryOf(input), bookedBy.map(entryOf)),
    mayBeThis: (payment, { input }) => isBookedAsSent(payment, input),
    onAnswer: (payment, _input, sent) => {
      if (sent.asked) onSaved(payment);
      else onEarlier();
    },
  });
  return { ...save, sub: packageNow(listed, save.last, current) };
}
