import { bookedOtherwise } from '@ab/client-core';
import { payCeiling, type TeacherPaymentResult } from '@ab/money';
import { useState } from 'react';
import {
  type PayInput,
  usePayTeacher,
} from '@/features/finance/teacher-earnings/payments/use-pay-teacher';
import type { PayDialogProps } from './PayDialog.types';

/** The server answered with an earlier payment: another amount, or one voided since. */
const isEarlier = ({ payment }: TeacherPaymentResult, { body }: PayInput): boolean =>
  payment.voided_at !== null || bookedOtherwise({ amount: body.amount, currency: 'EGP' }, payment);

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
  const save = usePayTeacher({ teacherId: teacher.id, paid }, (result, sent) => {
    if (isEarlier(result, sent)) setCeiling((held) => Math.max(0, held - paidBy(result)));
    else onSaved(result.replayed);
  });
  const { answer, input } = save.last ?? {};
  const earlier = answer && input && isEarlier(answer, input) ? answer.payment : null;
  return { ...save, ceiling, owed: Math.min(owed, ceiling), earlier };
}
