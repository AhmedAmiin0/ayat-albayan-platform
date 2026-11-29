import { amountFromStripe, parseAmount } from '@ab/money';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState, type SubmitEvent } from 'react';
import { MONEY_KEY } from '@/features/finance/subscriptions';
import { paidAtFor, updatePayment, type PaymentView } from '@/features/finance/payments/api';
import { amountProblem } from './amount-problem';
import { paidAtDay } from './pay-day';
import type { PaymentForm } from './PaymentFields';

export function useEditPayment(payment: PaymentView, onClose: () => void) {
  const queryClient = useQueryClient();
  const [form, setForm] = useState<PaymentForm>({
    amount: String(payment.amount),
    method: payment.method,
    day: paidAtDay(new Date(payment.paid_at)),
    note: payment.note ?? '',
  });
  const [error, setError] = useState<string | null>(null);
  const locked = amountFromStripe(payment.method);
  const save = useMutation({
    mutationFn: (amount: number) =>
      updatePayment(payment.id, {
        ...(locked ? {} : { amount }),
        method: form.method,
        paidAt: paidAtFor(form.day),
        note: form.note.trim() || null,
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: MONEY_KEY });
      onClose();
    },
  });
  const submit = (e: SubmitEvent) => {
    e.preventDefault();
    const amount = locked ? payment.amount : parseAmount(form.amount);
    setError(amountProblem(amount !== null, form.amount));
    if (amount !== null) save.mutate(amount);
  };
  const set = (patch: Partial<PaymentForm>) => setForm((f) => ({ ...f, ...patch }));
  return { form, set, amountError: error, locked, save, submit };
}
