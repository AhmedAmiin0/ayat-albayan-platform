import { PAYMENT_METHODS } from '@ab/catalog';
import type { TeacherEarningView, TeacherPaymentView } from '@ab/money';
import { t, type FilterPill } from '@ab/mobile-kit';
import { egp } from '@/earnings/lib/format';
import { earningsErrorText } from '@/earnings/lib/earnings-errors';
import type { MethodChoice } from './PayForm.types';

export const methodPills = (): FilterPill<MethodChoice>[] =>
  PAYMENT_METHODS.map((value) => ({ value, label: t.enums.paymentMethod[value] }));

export function summaryOf(
  selected: ReadonlyMap<string, TeacherEarningView>,
  ceiling: number,
): string {
  if (selected.size === 0) return `${t.earnings.payAll}: ${egp(ceiling)}`;
  return t.earnings.chosenSummary
    .replace('{count}', String(selected.size))
    .replace('{amount}', egp(ceiling));
}

interface Problems {
  earlier: Pick<TeacherPaymentView, 'amount'> | undefined;
  error: Error | null;
  unread: boolean;
}

export function problemsOf({ earlier, error, unread }: Problems): string[] {
  const lines = [
    earlier && t.payments.bookedEarlier.replace('{amount}', egp(earlier.amount)),
    error && earningsErrorText(error),
    unread && t.earnings.mobile.loadFailed,
  ];
  return lines.filter((line) => typeof line === 'string');
}

interface Busy {
  saving: boolean;
  reading: boolean;
}

export function submitLabelOf({ saving, reading }: Busy): string {
  if (saving) return t.earnings.saving;
  return reading ? t.common.loading : t.earnings.confirm;
}
