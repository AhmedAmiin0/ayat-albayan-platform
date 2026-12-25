import { bookedOtherwise, salesPaymentCalls } from '@ab/client-core';
import { useMutation, useMutationState, useQueryClient } from '@tanstack/react-query';
import { call } from '@ab/mobile-kit';
import { useAttachmentPaths } from '@/payments/receipts/attachments';
import { familyReadAt, refreshFamily } from '@/sales-subscribe/lib/family';
import type { BookedAnswer } from '@/sales-subscribe/lib/transfer-entries.types';
import type { TransferInput } from '@/sales-subscribe/lib/transfer-form';
import { uploadSalesReceipt } from './upload-sales-receipt';

const payments = salesPaymentCalls(call);

interface SalesPaymentOptions {
  phone: string;
  /** The chat's phone for a child not hers (sales.renew_any); none for hers. */
  bind: { phone?: string };
  /** The entry's id: a save and its refusal are found by it. */
  clientRequestId: string;
  /** Called for every booked transfer, also when its form has left the screen by then. */
  onBooked: (subscriptionId: string, answer: Omit<BookedAnswer, 'nextId'>) => void;
}

/** R-ASST-04: each photo uploads once; the API sets the bank method. */
export function useSalesPayment({ phone, bind, clientRequestId, onBooked }: SalesPaymentOptions) {
  const client = useQueryClient();
  const attachmentPaths = useAttachmentPaths((id, receipt) =>
    uploadSalesReceipt(id, receipt, bind),
  );
  const mutationKey = ['sales', 'payments', 'create', clientRequestId];

  const { mutate } = useMutation({
    mutationKey,
    mutationFn: async (input: TransferInput & { clientRequestId: string }) => {
      const attachments = await attachmentPaths(input.subscriptionId, input.attachments);
      return payments.create({
        subscriptionId: input.subscriptionId,
        amount: input.amount,
        currency: input.currency,
        paidAt: input.paidAt,
        ...(attachments.length ? { attachments } : {}),
        ...(input.note === null ? {} : { note: input.note }),
        clientRequestId: input.clientRequestId,
        ...bind,
      });
    },
    onSuccess: (payment, input) =>
      onBooked(input.subscriptionId, {
        clientRequestId: input.clientRequestId,
        booking: {
          payment,
          earlier: bookedOtherwise(input, payment),
          listReadAt: familyReadAt(client, phone),
          seen: false,
        },
      }),
    onSettled: () => refreshFamily(client, phone),
  });
  // Read by the entry's id: what `useMutation` knows of a save goes with the form that sent it.
  const last = useMutationState({ filters: { mutationKey }, select: (m) => m.state }).at(-1);
  return { mutate, saving: last?.status === 'pending', error: last?.error ?? null };
}
