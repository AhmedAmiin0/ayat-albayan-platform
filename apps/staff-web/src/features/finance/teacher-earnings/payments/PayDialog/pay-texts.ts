import type { TeacherPaymentView } from '@ab/money';
import { t } from '@ab/web-kit';
import { moneyText } from '@/features/finance/subscriptions';

export const messagesFor = (ceiling: number) => ({
  required: t.common.required,
  invalid: t.payments.mobile.amountInvalid,
  overpayment: t.earnings.overpayment.replace('{amount}', moneyText(ceiling, 'EGP')),
  ...t.payments.error,
});

export const summaryOf = (count: number, owed: number): string =>
  count > 0
    ? t.earnings.chosenSummary
        .replace('{count}', String(count))
        .replace('{amount}', moneyText(owed, 'EGP'))
    : `${t.earnings.payAll}: ${moneyText(owed, 'EGP')}`;

export const earlierText = ({ amount, currency }: TeacherPaymentView): string =>
  t.payments.bookedEarlier.replace('{amount}', moneyText(amount, currency));
