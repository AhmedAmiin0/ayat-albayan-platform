import { amountProblem, earningIdsOf, parseAmount, payCeiling } from '@ab/money';
import { useId, useState, type SubmitEvent } from 'react';
import { t, useUploadMaxBytes } from '@ab/web-kit';
import { paidAtDay, receiptProblem, type PaymentForm } from '@/features/finance/payments';
import { moneyText } from '@/features/finance/subscriptions';
import { usePayTeacher } from '@/features/finance/teacher-earnings/payments/use-pay-teacher';
import type { PayDialogProps } from './PayDialog.types';

export function usePayDialog({ teacher, selected, outstanding, onSaved }: PayDialogProps) {
  const formId = useId();
  const ceiling = payCeiling(selected, outstanding);
  const maxBytes = useUploadMaxBytes();
  const [form, setForm] = useState<PaymentForm>({
    amount: String(ceiling),
    method: 'bank',
    day: paidAtDay(),
    note: '',
  });
  const [file, setFile] = useState<File | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [amountError, setAmountError] = useState<string | null>(null);
  const save = usePayTeacher(teacher.id, onSaved);
  const submit = (e: SubmitEvent) => {
    e.preventDefault();
    const bad = receiptProblem(file, maxBytes);
    setProblem(bad && t.payments.error[bad]);
    const amount = parseAmount(form.amount);
    const why = amountProblem({ amount, text: form.amount, ceiling });
    const texts = {
      required: t.common.required,
      invalid: t.payments.mobile.amountInvalid,
      overpayment: t.earnings.overpayment.replace('{amount}', moneyText(ceiling, 'EGP')),
    };
    setAmountError(why && texts[why]);
    if (!bad && !why) save.mutate({ form, file, earningIds: earningIdsOf(selected) });
  };
  const patch = (p: Partial<PaymentForm>) => setForm((f) => ({ ...f, ...p }));
  return { formId, ceiling, form, patch, file, setFile, problem, amountError, save, submit };
}
