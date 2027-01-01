import { bookedOtherwise, sentOtherwise, teacherEarningCalls, uploadOnce } from '@ab/client-core';
import {
  type AnsweredSend,
  onTheWay,
  useMoneySave,
  type MoneySend,
} from '@ab/client-core/money-save';
import { paidTowards, sameEarnings, teacherPaymentCreateSchema } from '@ab/money';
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
  /** The ticked sessions; undefined while none is. */
  earningIds?: readonly string[] | undefined;
  /** Whether a payment is what stands in the form; `own`: the form sent it. */
  fits: (sent: PayInput, own: boolean) => boolean;
  /** This payment is recorded, now or by an earlier try; not an earlier try's other amount. */
  onPaid: (replayed: boolean) => void;
  /** An earlier try's payment was booked in place of this one. */
  onEarlier: () => void;
}

const entryOf = (input: PayInput) => ({ ...input, currency: 'EGP' });

/**
 * An earlier payment that is not the one sent, or voided since. An answer does not say which
 * lessons it paid, so a try for others leaves that open. Teacher money is EGP.
 */
const isOther = ({ payment }: Answer, { input, bookedBy }: AnsweredSend<PayInput>): boolean =>
  payment.voided_at !== null ||
  bookedOtherwise({ amount: input.amount, currency: 'EGP' }, payment) ||
  sentOtherwise(input, bookedBy.map(entryOf)) ||
  bookedBy.some(({ earningIds }) => !sameEarnings(earningIds, input.earningIds));

const payTarget = (teacherId: string): string => `teacher-pay ${teacherId}`;

/** The payment that was on its way for the teacher when the form opened. */
export function usePayOnTheWay(teacherId: string): PayInput | undefined {
  const client = useQueryClient();
  const [sent] = useState(
    () =>
      client
        .getMutationCache()
        .find<unknown, Error, MoneySend<PayInput>>(onTheWay(payTarget(teacherId)))?.state.variables
        ?.input,
  );
  return sent;
}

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
export function usePayTeacher(options: PayTeacherOptions) {
  const { teacherId, paid, earningIds, fits, onPaid, onEarlier } = options;
  const client = useQueryClient();
  const receiptPath = useReceiptPath(teacherId);
  const [paidAtFirst] = useState(paid);
  const [paidEarlier, setPaidEarlier] = useState(0);
  const [counted, setCounted] = useState(false);

  const money = useMoneySave<PayInput, Answer>({
    target: payTarget(teacherId),
    standing: paid,
    makeId: requestId,
    save: async (input, clientRequestId) => {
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
    replayed: ({ replayed }) => replayed,
    fits: (answer, sent) => fits(sent.input, sent.own) && !isOther(answer, sent),
    onAnswer: ({ payment, replayed }, _input, { asked, mark, bookedBy }) => {
      if (asked) onPaid(replayed);
      else onEarlier();
      // First sent on a lower sum, it may be counted in what the form opened with.
      const mayBeCounted = Number(mark.standing) < paidAtFirst;
      setCounted(mayBeCounted);
      if (asked || mayBeCounted) return;
      const taken = paidTowards({ payment, sends: bookedBy, earningIds });
      setPaidEarlier((sum) => sum + taken);
    },
  });
  const { send, saving, sending, blocked, last, error, earlier } = money;
  return {
    ...{ send, saving, sending, blocked, error, earlier: earlier?.payment },
    /** The sum of all that earlier tries turned out to have paid from this form. */
    paidEarlier,
    /** An earlier payment may be counted already in what the form opened with. */
    counted,
    /** The amount of a save without an answer: it goes out again whatever is owed by now. */
    unanswered: error ? last?.input.amount : undefined,
    /** Sent before and not booked otherwise: its id goes out again, so no figures are needed. */
    known: saving || (last !== undefined && !earlier),
  };
}
