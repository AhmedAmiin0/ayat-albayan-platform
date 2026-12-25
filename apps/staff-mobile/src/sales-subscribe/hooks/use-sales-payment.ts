import { salesPaymentCalls } from '@ab/client-core';
import type { SalesPaymentView } from '@ab/shared';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { call } from '@ab/mobile-kit';
import { useAttachmentPaths } from '@/payments/receipts/attachments';
import { refreshFamily } from '@/sales-subscribe/lib/family';
import type { TransferInput } from '@/sales-subscribe/lib/transfer-form';
import { uploadSalesReceipt } from './upload-sales-receipt';

const payments = salesPaymentCalls(call);

interface SalesPaymentOptions {
  phone: string;
  /** The chat's phone for a child not hers (sales.renew_any); none for hers. */
  bind: { phone?: string };
  /** Called for every booked transfer, also when its form has left the screen by then. */
  onBooked: (payment: SalesPaymentView, subscriptionId: string) => void;
}

/** R-ASST-04: each photo uploads once; the API sets the bank method. */
export function useSalesPayment({ phone, bind, onBooked }: SalesPaymentOptions) {
  const client = useQueryClient();
  const attachmentPaths = useAttachmentPaths((id, receipt) =>
    uploadSalesReceipt(id, receipt, bind),
  );

  return useMutation({
    mutationKey: ['sales', 'payments', 'create'],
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
    onSuccess: (payment, input) => onBooked(payment, input.subscriptionId),
    onSettled: () => refreshFamily(client, phone),
  });
}
