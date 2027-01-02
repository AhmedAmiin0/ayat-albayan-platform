import { earlierWords } from '@ab/client-core';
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
import type { ReadState } from '@/payments';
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
  /** Its amount is the one that was entered. */
  same: boolean;
  /** What is still owed; undefined until that is known. */
  rest: number | undefined;
  error: Error | null;
  unread: boolean;
}

interface Left {
  owed: number;
  /** An earlier payment may be counted already in the sums of the ticked sessions. */
  counted: boolean;
  ticked: boolean;
  read: ReadState;
}

/** What is still owed, when the sums are those of now; ticked ones stay as they were ticked. */
export const restOf = ({ owed, counted, ticked, read }: Left): number | undefined =>
  read === 'current' && !(counted && ticked) ? owed : undefined;

const earlierLine = ({ earlier, rest, same }: Pick<Problems, 'earlier' | 'rest' | 'same'>) =>
  earlier &&
  earlierWords(t.payments, {
    amount: egp(earlier.amount),
    rest: rest === undefined ? undefined : egp(rest),
    same,
  });

export function problemsOf({ error, unread, ...booked }: Problems): string[] {
  const lines = [
    earlierLine(booked),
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
