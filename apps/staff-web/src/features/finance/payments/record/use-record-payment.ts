import type { PaymentKind } from '@ab/catalog';
import { bookedOtherwise, type SentAmount } from '@ab/client-core';
import { parseAmount, paymentCreateSchema, type PaymentView } from '@ab/money';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  MONEY_KEY,
  refreshMoneyWrite,
  type SubscriptionView,
} from '@/features/finance/subscriptions/api';
import { paidAtFor, recordPayment, uploadReceipt } from '@/features/finance/payments/api';
import { useUploadOnce } from '@/features/finance/payments/attachments/attachments';
import type { PaymentForm } from './PaymentFields';
import { forgetRequestId } from './request-ids';

export type SaveInput = {
  sub: SubscriptionView;
  clientRequestId: string;
  form: PaymentForm;
  file: File | null;
  /** Sent only for a bank payment; the dialog clears them when the method changes. */
  attachments?: File[];
  /** What was sent; another currency than the package's is converted by the API (fx at paid_at). */
  currency: string;
  kind: PaymentKind;
  /** The booking's invoice is the receipt, so no upload. */
  invoiceId?: string;
};

/** What an earlier try booked under this id, when its amount is not the one sent now. */
const bookedBefore = (sent: SentAmount, booked: PaymentView): PaymentView | null =>
  bookedOtherwise(sent, booked) ? booked : null;

/**
 * One upload per file and clientRequestId, so a lost reply never books twice. `onEarlier` gets the
 * payment that an earlier try booked with another amount.
 */
export function useRecordPayment(
  onSaved: () => void,
  onEarlier: (sub: SubscriptionView, booked: PaymentView) => void,
) {
  const queryClient = useQueryClient();
  const uploadOnce = useUploadOnce(uploadReceipt);

  async function attachmentPaths(sub: SubscriptionView, input: SaveInput): Promise<string[]> {
    if (input.form.method !== 'bank') return [];
    const paths: string[] = [];
    for (const file of input.attachments ?? [])
      paths.push(await uploadOnce(sub.id, file, input.clientRequestId));
    return paths;
  }

  return useMutation({
    // Offline it fails at once and says so; paused, it would hold the dialog without a word.
    networkMode: 'always',
    mutationFn: async (input: SaveInput) => {
      const { sub, form, file, currency, kind, invoiceId, clientRequestId } = input;
      const amount = parseAmount(form.amount);
      if (amount === null) throw new Error('amount');
      const receiptPath = file ? await uploadOnce(sub.id, file, clientRequestId) : null;
      const attachments = await attachmentPaths(sub, input);
      const booked = await recordPayment({
        subscriptionId: sub.id,
        amount,
        currency,
        kind,
        ...(invoiceId ? { invoiceId } : {}),
        method: paymentCreateSchema.shape.method.parse(form.method),
        paidAt: paidAtFor(form.day),
        receiptPath,
        ...(attachments.length > 0 ? { attachments } : {}),
        note: form.note.trim() || null,
        clientRequestId,
      });
      return bookedBefore({ amount, currency }, booked);
    },
    // Not awaited: the answer frees the dialog, however long the money is read again.
    onSuccess: (earlier, { sub, clientRequestId }) => {
      forgetRequestId(sub.id, clientRequestId);
      void refreshMoneyWrite(queryClient);
      if (earlier) onEarlier(sub, earlier);
      else onSaved();
    },
    onError: () => void queryClient.invalidateQueries({ queryKey: MONEY_KEY }),
  });
}
