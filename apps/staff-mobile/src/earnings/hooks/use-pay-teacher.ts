import {
  bookedOtherwise,
  teacherEarningCalls,
  uploadOnce,
  useMoneySave,
  type FollowedSave,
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
  /** Whether a payment found on its way is what stands in the form. */
  fits: (sent: PayInput) => boolean;
  /** This payment is recorded, now or by an earlier try; not an earlier try's other amount. */
  onPaid: (replayed: boolean) => void;
}

type Sent = FollowedSave<PayInput, Answer>;

/** What an earlier try booked: not what the form asks, or voided since. Teacher money is EGP. */
function earlierOf({ asked, input }: Sent, { payment, replayed }: Answer) {
  const voided = payment.voided_at !== null;
  const other = voided || bookedOtherwise({ amount: input.amount, currency: 'EGP' }, payment);
  return !asked || (replayed && other) ? payment : undefined;
}

const paidBy = ({ voided_at, amount }: Answer['payment']): number =>
  voided_at === null ? amount : 0;

const earlierIn = (last: Sent | undefined) => last?.answer && earlierOf(last, last.answer);

/** The next payment uploads anew: the one before it holds the old path. */
function useReceiptPath(teacherId: string) {
  const [receiptOnce] = useState(() => uploadOnce<string>());
  return async ({ receipt }: PayInput, clientRequestId: string) =>
    receipt
      ? receiptOnce(`${clientRequestId} ${receipt.uri}`, () =>
          uploadTeacherReceipt(teacherId, receipt),
        )
      : null;
}

/**
 * Records a teacher payment: the receipt goes up first (once, a retry after a failed POST does not
 * upload it again), then the payment with its clientRequestId, which goes out again until the API
 * answers: a retry after a lost reply returns the payment already recorded (rule 8).
 */
export function usePayTeacher({ teacherId, paid, fits, onPaid }: PayTeacherOptions) {
  const client = useQueryClient();
  const receiptPath = useReceiptPath(teacherId);
  const [paidAtFirst] = useState(paid);
  const [paidEarlier, setPaidEarlier] = useState(0);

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
        // Also with no form open: a read begun before the booking would answer the old sum later.
        void client.invalidateQueries({
          queryKey: earningsKeys.ofTeacher(teacherId),
          refetchType: 'all',
        }),
    },
    fits: (_answer, sent) => fits(sent),
    onAnswer: (answer, _input, sent) => {
      const found = earlierOf(sent, answer);
      // A payment first sent on a lower sum is counted in what the form opened with.
      const counted = Number(sent.mark.standing) < paidAtFirst;
      if (!found) onPaid(answer.replayed);
      else if (!counted) setPaidEarlier((sum) => sum + paidBy(found));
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
