import {
  bookedOtherwise,
  teacherEarningCalls,
  uploadOnce,
  useMoneySave,
  type SentSave,
} from '@ab/client-core';
import { teacherPaymentCreateSchema } from '@ab/money';
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { call } from '@ab/mobile-kit';
import { requestId } from '@/core/lib/http/request-id';
import type { PayInput } from '@/earnings/lib/pay-draft';
import { uploadTeacherReceipt } from './upload-receipt';
import { earningsKeys } from '@/core/lib/keys';

const calls = teacherEarningCalls(call);
/** The form lists the manual methods only; the platform's card is never a teacher payment. */
const manualMethod = teacherPaymentCreateSchema.shape.method;

type Answer = Awaited<ReturnType<typeof calls.record>>;

interface PayTeacherOptions {
  teacherId: string;
  /** What the teacher has been paid so far, as the server says. */
  paid: number;
  /** This payment is recorded, now or by an earlier try; not an earlier try's other amount. */
  onPaid: (replayed: boolean) => void;
}

/** What an earlier try booked: not what was sent now, or voided since. Teacher money is EGP. */
function earlierOf({ amount }: PayInput, { payment, replayed }: Answer) {
  const voided = payment.voided_at !== null;
  const other = voided || bookedOtherwise({ amount, currency: 'EGP' }, payment);
  return replayed && other ? payment : undefined;
}

const paidBy = ({ voided_at, amount }: Answer['payment']): number =>
  voided_at === null ? amount : 0;

const earlierIn = (last: SentSave<PayInput, Answer> | undefined) =>
  last?.answer && earlierOf(last.input, last.answer);

/**
 * Records a teacher payment: the receipt goes up first (once, a retry after a failed POST does not
 * upload it again), then the payment with its clientRequestId, which goes out again until the API
 * answers: a retry after a lost reply returns the payment already recorded (rule 8).
 */
export function usePayTeacher({ teacherId, paid, onPaid }: PayTeacherOptions) {
  const client = useQueryClient();
  const [receiptOnce] = useState(() => uploadOnce<string>());
  const [paidEarlier, setPaidEarlier] = useState(0);

  // The next payment uploads anew: the one before it holds the old path.
  const receiptPath = async ({ receipt }: PayInput, clientRequestId: string) =>
    receipt
      ? receiptOnce(`${clientRequestId} ${receipt.uri}`, () =>
          uploadTeacherReceipt(teacherId, receipt),
        )
      : null;

  const { send, saving, last, error } = useMoneySave({
    target: `teacher-pay ${teacherId}`,
    standing: paid,
    makeId: requestId,
    save: async (input: PayInput, clientRequestId) => {
      const path = await receiptPath(input, clientRequestId);
      return calls.record(teacherId, {
        clientRequestId,
        amount: input.amount,
        method: manualMethod.parse(input.method),
        paidAt: input.paidAt,
        ...(input.earningIds ? { earningIds: input.earningIds } : {}),
        ...(path ? { receiptPath: path } : {}),
      });
    },
    effects: {
      onSettled: () =>
        void client.invalidateQueries({ queryKey: earningsKeys.ofTeacher(teacherId) }),
    },
    onAnswer: (answer, input) => {
      const found = earlierOf(input, answer);
      if (found) setPaidEarlier((sum) => sum + paidBy(found));
      else onPaid(answer.replayed);
    },
  });
  const earlier = earlierIn(last);
  return {
    send,
    saving,
    error,
    earlier,
    /** The sum of all that earlier tries turned out to have paid from this form. */
    paidEarlier,
    /** The amount of a save without an answer: it goes out again whatever is owed by now. */
    unanswered: error ? last?.input.amount : undefined,
    /** Sent before and not booked otherwise: its id goes out again, so no figures are needed. */
    known: saving || (last !== undefined && !earlier),
  };
}
