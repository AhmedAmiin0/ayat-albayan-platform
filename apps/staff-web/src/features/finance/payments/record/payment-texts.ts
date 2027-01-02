import type { PaymentKind } from '@ab/catalog';
import { earlierWords } from '@ab/client-core';
import { dueOf, owedFor, type PaymentView } from '@ab/money';
import { t } from '@ab/web-kit';
import type { PaymentInput } from './RecordPaymentDialog.types';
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

type Sending = Pick<PaymentInput, 'file' | 'attachments'> & { kind: PaymentKind; saving: boolean };

export function submitLabel({ kind, saving, file, attachments }: Sending): string {
  const uploads = file !== null || attachments.length > 0;
  if (saving) return uploads ? t.payments.uploading : t.common.saving;
  return kind === 'refund' ? t.finance.refund : t.payments.record;
}

/** What the page says once it is done. */
export const recordedText = (kind: PaymentKind): string =>
  kind === 'refund' ? t.finance.refundSaved : t.payments.saved;

export const paidOfText = (sub: SubscriptionView): string =>
  t.payments.paidOf
    .replace('{paid}', moneyText(sub.paid, sub.currency))
    .replace('{price}', moneyText(owedFor(sub), sub.currency));

interface Earlier {
  kind: PaymentKind;
  /** The package as it was read after the earlier payment; undefined until then. */
  now: SubscriptionView | undefined;
  /** Its amount is the one that was entered. */
  same: boolean;
}

/** The booked amount as the family sent it, not the converted one. */
export function earlierText(booked: PaymentView, { kind, now, same }: Earlier): string {
  const sent = booked.original ?? booked;
  const amount = moneyText(sent.amount, sent.currency);
  const refunded = same ? t.finance.refundedSame : t.finance.refundedEarlier;
  if (kind === 'refund') return refunded.replace('{amount}', amount);
  const rest = now && moneyText(dueOf(now, now.paid), now.currency);
  return earlierWords(t.payments, { amount, rest, same });
}

const offlineText = (kind: PaymentKind): string =>
  kind === 'refund' ? t.finance.refundOffline : t.payments.mobile.offline;

/**
 * A storage failure (not an ApiError) is the upload; no answer at all (fetch's TypeError) may still
 * have been recorded, so it says so (a retry is safe); anything else maps through payments.error.
 */
export function saveErrorText(e: unknown, kind: PaymentKind): string {
  if (e instanceof TypeError) return offlineText(kind);
  const text = apiErrorText(e, { ...t.payments.error, ...t.finance.error });
  const upload = text === t.common.error && e instanceof Error && e.name === 'StorageError';
  return upload ? t.payments.mobile.uploadFailed : text;
}
