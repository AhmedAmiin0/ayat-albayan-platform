import { type AnsweredSend, bookedOtherwise, type MoneySend, onTheWay } from '@ab/client-core';
import { earningIdsOf, payCeiling, sameEarnings, type TeacherPaymentResult } from '@ab/money';
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import {
  type PayInput,
  payTarget,
  usePayTeacher,
} from '@/features/finance/teacher-earnings/payments/use-pay-teacher';
import type { PayDialogProps } from './PayDialog.types';

/**
 * The server answered with the payment that was sent, and it stands. It does not say which lessons
 * it paid, so an earlier try for others leaves that open.
 */
const isSent = (
  { payment, replayed }: TeacherPaymentResult,
  { input, bookedBy }: AnsweredSend<PayInput>,
): boolean =>
  payment.voided_at === null &&
  !bookedOtherwise({ amount: input.body.amount, currency: 'EGP' }, payment) &&
  !(replayed && bookedBy.some(({ earningIds }) => !sameEarnings(earningIds, input.earningIds)));

const paidBy = ({ payment }: TeacherPaymentResult): number =>
  payment.voided_at === null ? payment.amount : 0;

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

/** The pay's save, with what may still be paid from here. */
export function usePaySave(props: PayDialogProps) {
  const { teacher, selected, outstanding, paid, onSaved } = props;
  const owed = payCeiling(selected, outstanding);
  // As it was when the dialog opened, less what it finds booked: after a lost answer the balance
  // read again may already count this very payment, and the press that asks for its answer must
  // still go out. The server refuses an overpayment.
  const [ceiling, setCeiling] = useState(owed);
  const [paidAtFirst] = useState(paid);
  const sent = useSentEntry(props);
  const save = usePayTeacher(
    { teacherId: teacher.id, paid },
    {
      // Found on its way when the dialog opened: is it for the sessions that are ticked now?
      // The page may drop a paid lesson's tick before the answer to its payment is here.
      fits: (result, sent) =>
        isSent(result, sent) &&
        (sent.own || sameEarnings(sent.input.earningIds, earningIdsOf(selected))),
      onAnswer: (result, _input, answered) => {
        // A payment first sent on a lower sum is counted in what the dialog opened with.
        const counted = Number(answered.mark.standing) < paidAtFirst;
        if (answered.asked) onSaved(result.replayed);
        else if (!counted) setCeiling((held) => Math.max(0, held - paidBy(result)));
      },
    },
  );
  return {
    ...save,
    ceiling,
    owed: Math.min(owed, ceiling),
    earlier: save.earlier?.payment,
    sent,
  };
}
