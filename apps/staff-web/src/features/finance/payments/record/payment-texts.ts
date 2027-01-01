import type { PaymentKind } from '@ab/catalog';
import { earlierWords } from '@ab/client-core';
import { dueOf, owedFor, type PaymentView } from '@ab/money';
import { t } from '@ab/web-kit';
import {
  apiErrorText,
  moneyText,
  studentLabel,
  type SubscriptionView,
} from '@/features/finance/subscriptions';

/** All that is still owed, or the whole price of a paid one; a refund gives back all of it. */
export const defaultAmount = (sub: SubscriptionView, kind: PaymentKind): string =>
  String(kind === 'refund' ? sub.paid : dueOf(sub, sub.paid) || owedFor(sub));

/** What a `currency` payment is short of; null for a refund or another currency: not comparable. */
export const dueIn = (
  sub: SubscriptionView | null,
  { kind, currency }: { kind: PaymentKind; currency: string },
): number | null =>
  sub && kind === 'payment' && currency === sub.currency ? dueOf(sub, sub.paid) : null;

export function dialogTitle(sub: SubscriptionView | null, kind: PaymentKind): string {
  if (kind === 'refund') return t.finance.refundTitle;
  const name = sub && studentLabel(sub.student);
  return name ? t.payments.mobile.recordFor.replace('{student}', name) : t.payments.record;
}

export function submitLabel(kind: PaymentKind, saving: boolean): string {
  if (saving) return t.payments.uploading;
  return kind === 'refund' ? t.finance.refund : t.payments.record;
}

export const paidOfText = (sub: SubscriptionView): string =>
  t.payments.paidOf
    .replace('{paid}', moneyText(sub.paid, sub.currency))
    .replace('{price}', moneyText(owedFor(sub), sub.currency));

/** The booked amount as the family sent it, not the converted one; `now`: read after it. */
export function earlierText(booked: PaymentView, now: SubscriptionView | undefined): string {
  const { amount, currency } = booked.original ?? booked;
  const rest = now && moneyText(dueOf(now, now.paid), now.currency);
  return earlierWords(t.payments, { amount: moneyText(amount, currency), rest });
}

/**
 * A storage failure (not an ApiError) is the upload; no answer at all (fetch's TypeError) may still
 * have been recorded, so it says so (a retry is safe); anything else maps through payments.error.
 */
export function saveErrorText(e: unknown): string {
  if (e instanceof TypeError) return t.payments.mobile.offline;
  const text = apiErrorText(e, { ...t.payments.error, ...t.finance.error });
  const upload = text === t.common.error && e instanceof Error && e.name === 'StorageError';
  return upload ? t.payments.mobile.uploadFailed : text;
}
