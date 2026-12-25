import { mappedRouteForm } from '@ab/client-core';
import { earningIdsOf, parseAmount, payCeiling } from '@ab/money';
import { teacherEarningRoutes } from '@ab/shared';
import { useSelector } from '@tanstack/react-form';
import { useId, useState } from 'react';
import { t, useAppForm, useUploadMaxBytes } from '@ab/web-kit';
import { paidAtDay, paidAtFor } from '@/features/finance/payments';
import { moneyText } from '@/features/finance/subscriptions';
import { usePayTeacher } from '@/features/finance/teacher-earnings/payments/use-pay-teacher';
import { dateLabel } from '@/features/teaching/schedule';
import { payErrorText } from './pay-error-text';
import { payIssues } from './pay-issues';
import type { PayDialogProps, PayValues } from './PayDialog.types';

const noop = () => undefined;

const startValues = (ceiling: number): PayValues => ({
  amount: String(ceiling),
  method: 'bank',
  day: paidAtDay(),
  note: '',
  file: null,
});

function bodyOf(values: PayValues, clientRequestId: string) {
  const amount = parseAmount(values.amount);
  const paidAt = paidAtFor(values.day);
  const note = values.note.trim() || null;
  return amount === null ? null : { amount, method: values.method, paidAt, note, clientRequestId };
}

const messagesFor = (ceiling: number) => ({
  required: t.common.required,
  invalid: t.payments.mobile.amountInvalid,
  overpayment: t.earnings.overpayment.replace('{amount}', moneyText(ceiling, 'EGP')),
  ...t.payments.error,
});

const summaryOf = (count: number, ceiling: number) =>
  count > 0
    ? t.earnings.chosenSummary
        .replace('{count}', String(count))
        .replace('{amount}', moneyText(ceiling, 'EGP'))
    : `${t.earnings.payAll}: ${moneyText(ceiling, 'EGP')}`;

/** The amount defaults to what the ticked sessions owe; a refused pay keeps its own line. */
export function usePayDialog({ teacher, selected, outstanding, onSaved }: PayDialogProps) {
  // As it was when the dialog opened: after a lost answer the balance read again may already count
  // this very payment, and the press that asks for its answer must still go out. The server refuses
  // an overpayment.
  const [ceiling] = useState(() => payCeiling(selected, outstanding));
  const maxBytes = useUploadMaxBytes();
  const { save, requestId } = usePayTeacher(teacher.id, onSaved);
  const form = useAppForm(
    mappedRouteForm({
      route: teacherEarningRoutes.record,
      defaultValues: startValues(ceiling),
      check: (values: PayValues) => payIssues(values, { ceiling, maxBytes }),
      send: (body) => pay(body),
      toBody: (values: PayValues) => bodyOf(values, requestId),
    }),
  );
  function pay(body: Parameters<typeof save.mutateAsync>[0]['body']): Promise<unknown> {
    const file = form.state.values.file;
    return save.mutateAsync({ body, file, earningIds: earningIdsOf(selected) }).catch(noop);
  }
  const day = useSelector(form.store, (s) => s.values.day);
  return {
    form,
    formId: useId(),
    messages: messagesFor(ceiling),
    today: paidAtDay(),
    dayHint: dateLabel(day),
    blocked: ceiling <= 0,
    summary: summaryOf(selected.size, ceiling),
    refusal: save.isError ? payErrorText(save.error) : null,
  };
}
