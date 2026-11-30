import { round2 } from '@ab/core';
import { useId, useState, type SubmitEvent } from 'react';
import { t, useUploadMaxBytes } from '@ab/web-kit';
import { paidAtDay, receiptProblem } from '@/features/finance/payments';
import { usePayPayout } from '@/features/finance/payouts/pay/use-pay-payout';
import type { PayoutPayForm, PayPayoutDialogProps } from './PayPayoutDialog.types';

export function usePayPayoutDialog({ payout, onSaved }: PayPayoutDialogProps) {
  const formId = useId();
  const due = Math.max(0, round2(payout.amount - (payout.ledger_paid ?? 0)));
  const maxBytes = useUploadMaxBytes();
  const [form, setForm] = useState<PayoutPayForm>(() => ({
    day: paidAtDay(),
    method: 'bank',
    note: '',
  }));
  const [file, setFile] = useState<File | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const save = usePayPayout(payout, onSaved);
  const submit = (e: SubmitEvent) => {
    e.preventDefault();
    const bad = receiptProblem(file, maxBytes);
    setProblem(bad && t.payments.error[bad]);
    if (!bad) save.mutate({ ...form, file });
  };
  const patch = (p: Partial<PayoutPayForm>) => setForm((f) => ({ ...f, ...p }));
  const errors = { ...t.payouts.error, ...t.earnings.error };
  return { formId, due, form, patch, file, setFile, problem, save, submit, errors };
}
