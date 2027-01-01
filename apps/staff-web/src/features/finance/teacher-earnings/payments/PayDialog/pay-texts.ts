import { earlierWords } from '@ab/client-core';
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

interface Found {
  /** What the sessions still owe, once that is known. */
  rest: number | undefined;
  /** Its amount is the one that was entered. */
  same: boolean;
}

export const earlierText = (
  { amount, currency }: TeacherPaymentView,
  { rest, same }: Found,
): string =>
  earlierWords(t.payments, {
    amount: moneyText(amount, currency),
    rest: rest === undefined ? undefined : moneyText(rest, currency),
    same,
  });
