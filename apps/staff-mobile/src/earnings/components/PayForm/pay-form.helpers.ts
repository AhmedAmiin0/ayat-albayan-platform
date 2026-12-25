import { round2 } from '@ab/core';
import {
  payCeiling,
  sameEarnings,
  type TeacherEarningView,
  type TeacherPaymentView,
} from '@ab/money';
import { t } from '@ab/mobile-kit';
import { egp } from '@/earnings/lib/format';
import { earningsErrorText } from '@/earnings/lib/earnings-errors';
import type { PayDraft, PayInput } from '@/earnings/lib/pay-draft';

export const offeredDraft = (amount: number): PayDraft => ({
  amountText: String(amount),
  offered: true,
  daysAgo: 0,
  receipt: null,
});

export const changedDraft = (draft: PayDraft, patch: Partial<PayDraft>): PayDraft => ({
  ...draft,
  ...patch,
  offered: draft.offered === true && patch.amountText === undefined,
});

interface Entered {
  /** The amount, once one was entered or sent here. */
  typed: number | null;
  /** The ticked sessions; undefined while none is. */
  earningIds: readonly string[] | undefined;
}

/** Whether a payment sent from another form is the one on this form: its sessions and amount. */
export const isSamePay = (
  { typed, earningIds }: Entered,
  sent: Pick<PayInput, 'amount' | 'earningIds'>,
): boolean =>
  (typed === null || typed === sent.amount) && sameEarnings(earningIds, sent.earningIds);

interface Owed {
  selected: ReadonlyMap<string, TeacherEarningView>;
  outstanding: number;
  /** What earlier tries paid from this form. */
  paid: number;
}

/** The ticked rows stay as they were when ticked; the balance read again counts `paid` itself. */
export function leftToPay({ selected, outstanding, paid }: Owed): number {
  const uncounted = selected.size > 0 ? paid : 0;
  return Math.max(0, round2(payCeiling(selected, outstanding) - uncounted));
}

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
