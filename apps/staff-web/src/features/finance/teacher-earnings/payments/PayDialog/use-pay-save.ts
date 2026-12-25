import { bookedOtherwise, type FollowedSave } from '@ab/client-core';
import { earningIdsOf, payCeiling, sameEarnings, type TeacherPaymentResult } from '@ab/money';
import { useState } from 'react';
import {
  type PayInput,
  usePayTeacher,
} from '@/features/finance/teacher-earnings/payments/use-pay-teacher';
import type { PayDialogProps } from './PayDialog.types';

type Sent = FollowedSave<PayInput, TeacherPaymentResult>;

/** The server answered with an earlier payment: not what the form asks, or one voided since. */
const isEarlier = ({ payment }: TeacherPaymentResult, { asked, input }: Sent): boolean =>
  !asked ||
  payment.voided_at !== null ||
  bookedOtherwise({ amount: input.body.amount, currency: 'EGP' }, payment);

const paidBy = ({ payment }: TeacherPaymentResult): number =>
  payment.voided_at === null ? payment.amount : 0;

/** The pay's save, with what may still be paid from here. */
export function usePaySave(props: PayDialogProps) {
  const { teacher, selected, outstanding, paid, onSaved } = props;
  const owed = payCeiling(selected, outstanding);
  // As it was when the dialog opened, less what it finds booked: after a lost answer the balance
  // read again may already count this very payment, and the press that asks for its answer must
  // still go out. The server refuses an overpayment.
  const [ceiling, setCeiling] = useState(owed);
  const [paidAtFirst] = useState(paid);
  const save = usePayTeacher(
    { teacherId: teacher.id, paid },
    {
      // Found on its way when the dialog opened: is it for the sessions that are ticked now?
      fits: (_result, { earningIds }) => sameEarnings(earningIds, earningIdsOf(selected)),
      onAnswer: (result, _input, sent) => {
        // A payment first sent on a lower sum is counted in what the dialog opened with.
        const counted = Number(sent.mark.standing) < paidAtFirst;
        if (!isEarlier(result, sent)) onSaved(result.replayed);
        else if (!counted) setCeiling((held) => Math.max(0, held - paidBy(result)));
      },
    },
  );
  const { last } = save;
  const earlier = last?.answer && isEarlier(last.answer, last) ? last.answer.payment : null;
  return { ...save, ceiling, owed: Math.min(owed, ceiling), earlier };
}
