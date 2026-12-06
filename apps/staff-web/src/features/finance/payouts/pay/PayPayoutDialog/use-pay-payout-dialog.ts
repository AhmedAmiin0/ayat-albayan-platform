import { mappedRouteForm } from '@ab/client-core';
import { round2 } from '@ab/core';
import { payoutRoutes } from '@ab/shared';
import { useId } from 'react';
import { t, teacherLabel, useAppForm, useUploadMaxBytes } from '@ab/web-kit';
import { paidAtFor } from '@/features/finance/payments/api';
import { receiptIssues } from '@/features/finance/payments/attachments/receipt-issues';
import { paidAtDay } from '@/features/finance/payments/record/pay-day';
import { moneyFormText, moneyText } from '@/features/finance/subscriptions';
import { usePayPayout, type PayPayoutInput } from '@/features/finance/payouts/pay/use-pay-payout';
import type { PayPayoutDialogProps } from './PayPayoutDialog.types';

const toBody = (input: PayPayoutInput) => ({
  paidAt: paidAtFor(input.day),
  method: input.method,
  note: input.note.trim() || null,
});

const startValues = (): PayPayoutInput => ({ day: paidAtDay(), method: 'bank', note: '', file: null });

const messages = () =>
  moneyFormText({ ...t.payouts.error, ...t.earnings.error, ...t.payments.error });

/** Cash due is the amount minus per-session payments; one request settles ledger and payout. */
export function usePayPayoutDialog({ payout, onSaved }: PayPayoutDialogProps) {
  const maxBytes = useUploadMaxBytes();
  const save = usePayPayout(payout, onSaved);
  const form = useAppForm(
    mappedRouteForm({
      route: payoutRoutes.pay,
      defaultValues: startValues(),
      check: (input: PayPayoutInput) => receiptIssues(input.file, maxBytes),
      send: () => pay(),
      toBody,
    }),
  );
  function pay(): Promise<unknown> {
    return save.mutateAsync(form.state.values);
  }
  const due = Math.max(0, round2(payout.amount - (payout.ledger_paid ?? 0)));
  return {
    form,
    formId: useId(),
    messages: messages(),
    today: paidAtDay(),
    title: t.finance.payPayoutTitle.replace('{teacher}', teacherLabel(payout.teacher)),
    due: t.finance.payPayoutDue
      .replace('{month}', payout.month)
      .replace('{amount}', moneyText(due, 'EGP')),
  };
}
