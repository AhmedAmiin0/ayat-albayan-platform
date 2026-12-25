import { bookedOtherwise, paymentCalls, useMoneySave, type SentSave } from '@ab/client-core';
import { paymentCreateSchema, type PaymentView } from '@ab/money';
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

/** The booking of the save on the form, when it is an earlier try with another amount. */
function earlierOf(last: SentSave<PaymentInput, PaymentView> | undefined) {
  const booked = last?.answer;
  return booked && bookedOtherwise(last.input, booked) ? booked : undefined;
}

/** R-MOB-03 optimistic; one upload and one clientRequestId per payment so retries never double. */
export function useRecordPayment({ studentId, sub }: RecordPaymentOptions) {
  const sentFiles = useSentFiles();
  const { send, saving, last, error } = useMoneySave({
    target: paymentTarget(sub.id),
    standing: sub.paid,
    makeId: requestId,
    save: async (input: PaymentInput, clientRequestId) =>
      payments.create(paymentBody(input, clientRequestId, await sentFiles(input, clientRequestId))),
    effects: usePaidAtOnce(studentId),
  });
  const earlier = earlierOf(last);
  const finished = last?.status === 'success' && !earlier;
  return {
    send,
    saving,
    error,
    /** Sent before and not booked otherwise: its id goes out again, so no figures are needed. */
    known: saving || finished || error !== null,
    /** What an earlier try booked: what is entered now is not recorded. */
    earlier,
    /** Recorded as it was entered. */
    finished,
  };
}
