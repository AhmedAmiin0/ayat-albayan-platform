import { PAYMENT_KINDS } from '@ab/catalog';
import { bookedOtherwise, sentOtherwise } from '@ab/client-core';
import { forgetMoneySaves, type MoneySaveOptions, useMoneySave } from '@ab/client-core/money-save';
import { paymentCreateSchema, type PaymentRecorded } from '@ab/money';
import { useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { MONEY_KEY, refreshMoneyWrite } from '@/features/finance/subscriptions/api';
import { paidAtFor, recordPayment, uploadReceipt } from '@/features/finance/payments/api';
import { useUploadOnce } from '@/features/finance/payments/attachments/attachments';
import { isAnswer, staleAfterWrite } from '@/lib/query';
import { paymentTarget } from './payment-target';
import type { PaymentInput, PaymentTarget } from './RecordPaymentDialog.types';

type Upload = (file: File) => Promise<string>;

const kindSchema = z.enum(PAYMENT_KINDS);
const takesBack = z
  .record(kindSchema, kindSchema)
  .readonly()
  .decode({ payment: 'refund', refund: 'payment' });

/** As the payment is sent, without its files. */
const entryOf = ({ amount, currency, form }: PaymentInput) => ({
  amount,
  currency,
  method: paymentCreateSchema.shape.method.parse(form.method),
  paidAt: paidAtFor(form.day),
});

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
  onAnswer: MoneySaveOptions<PaymentInput, PaymentRecorded>['onAnswer'],
) {
  const queryClient = useQueryClient();
  const uploadOnce = useUploadOnce(uploadReceipt);
  /** The sums are as before the save that this one takes back: the next such is a new one. */
  const settleTakenBack = ({ sub: of }: PaymentInput) =>
    forgetMoneySaves(queryClient, paymentTarget(takesBack[kind], of));
  return useMoneySave<PaymentInput, PaymentRecorded>({
    target: paymentTarget(kind, sub ?? { id: '' }),
    standing: sub?.paid ?? 0,
    makeId: () => crypto.randomUUID(),
    save: async (input, clientRequestId) => {
      const subscriptionId = input.sub.id;
      const { form, invoiceId } = input;
      const files = await storedFiles(input, (file) =>
        uploadOnce(subscriptionId, file, clientRequestId),
      );
      return recordPayment({
        ...{ subscriptionId, kind, clientRequestId, ...entryOf(input), ...files },
        ...(invoiceId ? { invoiceId } : {}),
        note: form.note.trim() || null,
      });
    },
    effects: {
      onSuccess: (_booked, { input }) => {
        settleTakenBack(input);
        void refreshMoneyWrite(queryClient);
      },
      onError: (error, { input }) => {
        // Without an answer it may be booked all the same.
        if (!isAnswer(error)) settleTakenBack(input);
        void staleAfterWrite(queryClient, MONEY_KEY);
      },
    },
    replayed: ({ replayed }) => replayed,
    fits: (booked, { input, bookedBy }) =>
      !bookedOtherwise(input, booked) && !sentOtherwise(entryOf(input), bookedBy.map(entryOf)),
    mayBeThis: (booked, { input }) => !bookedOtherwise(input, booked),
    onAnswer,
  });
}
