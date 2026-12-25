import type { PaymentKind } from '@ab/catalog';
import { forgetMoneySaves, type MoneySaveOptions, useMoneySave } from '@ab/client-core';
import { paymentCreateSchema, type PaymentView } from '@ab/money';
import { useQueryClient } from '@tanstack/react-query';
import { MONEY_KEY, refreshMoneyWrite } from '@/features/finance/subscriptions/api';
import { paidAtFor, recordPayment, uploadReceipt } from '@/features/finance/payments/api';
import { useUploadOnce } from '@/features/finance/payments/attachments/attachments';
import { staleAfterWrite } from '@/lib/query';
import type { PaymentInput, PaymentTarget } from './RecordPaymentDialog.types';

type Upload = (file: File) => Promise<string>;

const TAKES_BACK: Record<PaymentKind, PaymentKind> = { payment: 'refund', refund: 'payment' };

const targetOf = (kind: PaymentKind, { id }: { id: string }) => `${kind} ${id}`;

/** The stored paths of the files that go with the payment, uploaded one after another. */
async function storedFiles({ form, file, attachments }: PaymentInput, upload: Upload) {
  const receiptPath = file ? await upload(file) : null;
  const paths: string[] = [];
  for (const extra of form.method === 'bank' ? attachments : []) paths.push(await upload(extra));
  return { receiptPath, ...(paths.length > 0 ? { attachments: paths } : {}) };
}

/**
 * Records a payment or a refund of `sub`. A repeated press sends the files stored with the first
 * one; a payment of its own stores them anew, as a stored file belongs to one payment.
 */
export function useRecordPayment(
  { sub, kind }: PaymentTarget,
  onAnswer: MoneySaveOptions<PaymentInput, PaymentView>['onAnswer'],
) {
  const queryClient = useQueryClient();
  const uploadOnce = useUploadOnce(uploadReceipt);
  return useMoneySave<PaymentInput, PaymentView>({
    target: targetOf(kind, sub ?? { id: '' }),
    standing: sub?.paid ?? 0,
    makeId: () => crypto.randomUUID(),
    save: async (input, clientRequestId) => {
      const subscriptionId = input.sub.id;
      const { form, amount, currency, invoiceId } = input;
      const files = await storedFiles(input, (file) =>
        uploadOnce(subscriptionId, file, clientRequestId),
      );
      return recordPayment({
        ...{ subscriptionId, amount, currency, kind, clientRequestId, ...files },
        ...(invoiceId ? { invoiceId } : {}),
        method: paymentCreateSchema.shape.method.parse(form.method),
        paidAt: paidAtFor(form.day),
        note: form.note.trim() || null,
      });
    },
    effects: {
      onSuccess: (_booked, { input }) => {
        forgetMoneySaves(queryClient, targetOf(TAKES_BACK[kind], input.sub));
        void refreshMoneyWrite(queryClient);
      },
      onError: () => void staleAfterWrite(queryClient, MONEY_KEY),
    },
    onAnswer,
  });
}
