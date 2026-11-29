import { amountFromStripe } from '@ab/money';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useId, useState, type SubmitEvent } from 'react';
import { t } from '@ab/web-kit';
import { apiErrorText, MONEY_KEY } from '@/features/finance/subscriptions';
import { paidAtFor, updatePayment } from '@/features/finance/payments/api';
import { paidAtDay } from '@/features/finance/payments/record/pay-day';
import type { PaymentForm } from '@/features/finance/payments/record/PaymentFields';
import type { EditPaymentDialogProps } from './EditPaymentDialog.types';

const ERRORS = { ...t.payments.error, ...t.finance.error };

export function useEditPaymentDialog({ payment, onClose }: EditPaymentDialogProps) {
  const formId = useId();
  const queryClient = useQueryClient();
  const [form, setForm] = useState<PaymentForm>({
    amount: String(payment.amount),
    method: payment.method,
    day: paidAtDay(new Date(payment.paid_at)),
    note: payment.note ?? '',
  });
  const save = useMutation({
    mutationFn: () =>
      updatePayment(payment.id, {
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
    save.mutate();
  };
  return {
    formId,
    form,
    set: (patch: Partial<PaymentForm>) => setForm((f) => ({ ...f, ...patch })),
    amountHint: amountFromStripe(payment.method)
      ? t.payments.editAmount.fromStripe
      : t.payments.editAmount.elsewhere,
    today: paidAtDay(),
    saving: save.isPending,
    error: save.isError ? apiErrorText(save.error, ERRORS) : null,
    submit,
  };
}
