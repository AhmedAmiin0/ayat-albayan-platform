import { mappedRouteForm } from '@ab/client-core';
import { amountFromStripe } from '@ab/money';
import { paymentRoutes } from '@ab/shared';
import { useSelector } from '@tanstack/react-form';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useId } from 'react';
import { t, useAppForm } from '@ab/web-kit';
import { moneyFormText } from '@/features/finance/subscriptions';
import { MONEY_KEY } from '@/features/finance/subscriptions/api';
import { paidAtFor, updatePayment, type PaymentPatch } from '@/features/finance/payments/api';
import { paidAtDay } from '@/features/finance/payments/record/pay-day';
import type { PaymentForm } from '@/features/finance/payments/record/PaymentFields';
import type { EditPaymentDialogProps } from './EditPaymentDialog.types';

/** No amount: a card's is Stripe's, any other's changes only through «Edit amount». */
const toBody = (form: PaymentForm) => ({
  method: form.method,
  paidAt: paidAtFor(form.day),
  note: form.note.trim() || null,
});

/** Audited, and the package status follows (UX-7, docs/65). */
export function useEditPaymentDialog({ payment, onClose }: EditPaymentDialogProps) {
  const queryClient = useQueryClient();
  const save = useMutation({
    mutationFn: (body: PaymentPatch) => updatePayment(payment.id, body),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: MONEY_KEY });
      onClose();
    },
  });
  const form = useAppForm(
    mappedRouteForm({
      route: paymentRoutes.update,
      defaultValues: {
        amount: String(payment.amount),
        method: payment.method,
        day: paidAtDay(new Date(payment.paid_at)),
        note: payment.note ?? '',
      },
      send: save.mutateAsync,
      toBody,
    }),
  );
  const values = useSelector(form.store, (s) => s.values);
  const set = (patch: Partial<PaymentForm>) => {
    const next = { ...values, ...patch };
    form.setFieldValue('method', next.method);
    form.setFieldValue('day', next.day);
    form.setFieldValue('note', next.note);
  };
  return {
    form,
    formId: useId(),
    values,
    set,
    messages: moneyFormText({ ...t.payments.error, ...t.finance.error }),
    amountHint: amountFromStripe(payment.method)
      ? t.payments.editAmount.fromStripe
      : t.payments.editAmount.elsewhere,
  };
}
