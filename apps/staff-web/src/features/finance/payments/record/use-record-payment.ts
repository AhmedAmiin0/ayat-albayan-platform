import type { PaymentKind } from '@ab/catalog';
import { bookedOtherwise, type BookedAmount, type SentAmount } from '@ab/client-core';
import { parseAmount, paymentCreateSchema } from '@ab/money';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import {
  MONEY_KEY,
  refreshMoneyWrite,
  type SubscriptionView,
} from '@/features/finance/subscriptions/api';
import { paidAtFor, recordPayment, uploadReceipt } from '@/features/finance/payments/api';
import { useUploadOnce } from '@/features/finance/payments/attachments/attachments';
import type { PaymentForm } from './PaymentFields';

export type SaveInput = {
  sub: SubscriptionView;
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
const bookedBefore = (sent: SentAmount, booked: BookedAmount): SentAmount | null =>
  bookedOtherwise(sent, booked) ? (booked.original ?? booked) : null;

/**
 * One clientRequestId and one upload per file until a payment is booked, so a lost reply never
 * books twice.
 */
export function useRecordPayment(onSaved: () => void) {
  const queryClient = useQueryClient();
  const [requestId, setRequestId] = useState(() => crypto.randomUUID());
  const uploadOnce = useUploadOnce(uploadReceipt, requestId);

  async function attachmentPaths(sub: SubscriptionView, input: SaveInput): Promise<string[]> {
    if (input.form.method !== 'bank') return [];
    const paths: string[] = [];
    for (const file of input.attachments ?? []) paths.push(await uploadOnce(sub.id, file));
    return paths;
  }

  return useMutation({
    mutationFn: async (input: SaveInput) => {
      const { sub, form, file, currency, kind, invoiceId } = input;
      const amount = parseAmount(form.amount);
      if (amount === null) throw new Error('amount');
      const receiptPath = file ? await uploadOnce(sub.id, file) : null;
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
        clientRequestId: requestId,
      });
      return bookedBefore({ amount, currency }, booked);
    },
    onSuccess: async (earlier) => {
      setRequestId(crypto.randomUUID());
      await refreshMoneyWrite(queryClient);
      if (!earlier) onSaved();
    },
    onError: () => void queryClient.invalidateQueries({ queryKey: MONEY_KEY }),
  });
}
