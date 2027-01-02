import { bookedOtherwise, sentOtherwise } from '@ab/client-core';
import { type AnsweredSend, type MoneySend, onTheWay } from '@ab/client-core/money-save';
import {
  earningIdsOf,
  paidTowards,
  payCeiling,
  sameEarnings,
  type TeacherPaymentResult,
} from '@ab/money';
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import {
  type PayInput,
  payTarget,
  usePayTeacher,
} from '@/features/finance/teacher-earnings/payments/use-pay-teacher';
import type { PayDialogProps } from './PayDialog.types';

const entryOf = ({ body }: PayInput) => ({ ...body, currency: 'EGP' });

/**
 * The server answered with the payment that was sent, and it stands; its day and method aside. It
 * does not say which lessons it paid, so an earlier try for others leaves that open.
 */
const isAlike = (
  { payment }: TeacherPaymentResult,
  { input, bookedBy }: AnsweredSend<PayInput>,
): boolean =>
  payment.voided_at === null &&
  !bookedOtherwise({ amount: input.body.amount, currency: 'EGP' }, payment) &&
  bookedBy.every(({ earningIds }) => sameEarnings(earningIds, input.earningIds));

const sendsOf = (bookedBy: readonly PayInput[]) =>
  bookedBy.map(({ body, earningIds }) => ({ amount: body.amount, earningIds }));

/** What was entered for the same lessons in a form that was left during its save. */
function useSentEntry({ teacher, selected }: PayDialogProps) {
  const client = useQueryClient();
  const [sent] = useState(() => {
    const input = client
      .getMutationCache()
      .find<unknown, Error, MoneySend<PayInput>>(onTheWay(payTarget(teacher.id)))?.state
      .variables?.input;
    return input && sameEarnings(input.earningIds, earningIdsOf(selected)) ? input : undefined;
  });
  return sent?.values;
}

/** The pay's save, with what may still be paid from here; `onEarlier`: another one was booked. */
export function usePaySave(props: PayDialogProps, onEarlier: () => void) {
  const { teacher, selected, outstanding, paid, onSaved } = props;
  const owed = payCeiling(selected, outstanding);
  // As it was when the dialog opened, less what it finds booked: after a lost answer the balance
  // read again may already count this very payment, and the press that asks for its answer must
  // still go out. The server refuses an overpayment.
  const [ceiling, setCeiling] = useState(owed);
  const [paidAtFirst] = useState(paid);
  const [counted, setCounted] = useState(false);
  const sent = useSentEntry(props);
  const ids = earningIdsOf(selected);
  // Found on its way when the dialog opened: is it for the sessions that are ticked now?
  // The page may drop a paid lesson's tick before the answer to its payment is here.
  const isForThese = (result: TeacherPaymentResult, sent: AnsweredSend<PayInput>) =>
    isAlike(result, sent) && (sent.own || sameEarnings(sent.input.earningIds, ids));
  const save = usePayTeacher(
    { teacherId: teacher.id, paid },
    {
      fits: (result, sent) =>
        isForThese(result, sent) && !sentOtherwise(sent.input.body, sent.bookedBy.map(entryOf)),
      mayBeThis: isForThese,
      onAnswer: ({ payment, replayed }, _input, { asked, mark, bookedBy }) => {
        if (asked) onSaved(replayed);
        else onEarlier();
        // First sent on a lower sum, it may be counted in what the dialog opened with.
        const mayBeCounted = Number(mark.standing) < paidAtFirst;
        setCounted(mayBeCounted);
        if (asked || mayBeCounted) return;
        const taken = paidTowards({ payment, sends: sendsOf(bookedBy), earningIds: ids });
        setCeiling((held) => Math.max(0, held - taken));
      },
    },
  );
  const left = Math.min(owed, ceiling);
  // The ticked sessions stay as they were when they were ticked.
  const unsure = counted && ids !== undefined;
  return {
    ...save,
    ceiling,
    owed: left,
    /** What the sessions still owe, when that is known. */
    rest: unsure ? undefined : left,
    earlier: save.earlier?.payment,
    same: save.mayBeThis,
    sent,
  };
}
