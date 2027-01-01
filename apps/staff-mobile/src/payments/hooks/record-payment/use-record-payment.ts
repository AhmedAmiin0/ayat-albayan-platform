import { bookedOtherwise, paymentCalls, sentOtherwise } from '@ab/client-core';
import { useMoneySave } from '@ab/client-core/money-save';
import { paymentCreateSchema, type PaymentRecorded } from '@ab/money';
import { call } from '@ab/mobile-kit';
import { requestId } from '@/core/lib/http/request-id';
import type { PaymentInput } from '@/payments/lib/optimistic';
import type { RecordPaymentOptions, SentFiles } from './record-payment.types';
import { paymentTarget } from './sent-payments';
import { usePaidAtOnce } from './use-paid-at-once';
import { useSentFiles } from './use-sent-files';

const payments = paymentCalls(call);

/** POST /payments: a receipt path and attachments only when there are some. */
function paymentBody(input: PaymentInput, clientRequestId: string, files: SentFiles) {
  return {
    clientRequestId,
    subscriptionId: input.subscriptionId,
    amount: input.amount,
    currency: input.currency,
    method: paymentCreateSchema.shape.method.parse(input.method),
    paidAt: input.paidAt,
    ...(files.receipt === undefined ? {} : { receiptPath: files.receipt }),
    ...(files.attachments.length ? { attachments: files.attachments } : {}),
  };
}

/** R-MOB-03 optimistic; one upload and one clientRequestId per payment so retries never double. */
export function useRecordPayment(options: RecordPaymentOptions) {
  const { studentId, sub, typed, onEarlier } = options;
  const sentFiles = useSentFiles();
  const currency = sub.currency;
  const { send, saving, sending, finished, earlier, error, mayBeThis } = useMoneySave({
    target: paymentTarget(sub.id),
    standing: sub.paid,
    makeId: requestId,
    save: async (input: PaymentInput, clientRequestId): Promise<PaymentRecorded> =>
      payments.create(paymentBody(input, clientRequestId, await sentFiles(input, clientRequestId))),
    effects: usePaidAtOnce(studentId),
    replayed: ({ replayed }) => replayed,
    onAnswer: (_booked, _input, { asked }) => {
      if (!asked) onEarlier?.();
    },
    mayBeThis: (booked, { input }) =>
      !bookedOtherwise({ amount: typed ?? input.amount, currency }, booked),
    fits: (booked, { input, bookedBy }) =>
      !bookedOtherwise(input, booked) &&
      !sentOtherwise(input, bookedBy) &&
      (typed === null || !bookedOtherwise({ amount: typed, currency }, booked)),
  });
  return {
    send,
    saving,
    /** The form's own payment is on its way: its amount stands until the answer. */
    sending,
    error,
    /** Sent before and not booked otherwise: its id goes out again, so no figures are needed. */
    known: saving || finished || error !== null,
    /** What an earlier try booked: what is entered now is not recorded. */
    earlier,
    /** Its amount is the one that stood in the form. */
    mayBeThis,
    /** Recorded as it was entered. */
    finished,
  };
}
