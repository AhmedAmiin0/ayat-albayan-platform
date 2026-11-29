import type { PaymentKind } from '@ab/catalog';
import { CURRENCY_ISOS, dueOf, owedFor } from '@ab/money';
import { t } from '@ab/web-kit';
import {
  apiErrorText,
  studentLabel,
  type SubscriptionView,
} from '@/features/finance/subscriptions';
import type { DueInOptions } from './RecordPaymentDialog.types';

export const defaultAmount = (s: SubscriptionView, kind: PaymentKind) =>
  String(kind === 'refund' ? s.paid : dueOf(s, s.paid) || owedFor(s));

/** What a `currency` payment still owes (less stays unpaid); null for a refund or another one. */
export const dueIn = (s: SubscriptionView | null, opts: DueInOptions): number | null =>
  s && opts.kind === 'payment' && opts.currency === s.currency ? dueOf(s, s.paid) : null;

export function dialogTitle(picked: SubscriptionView | null, refund: boolean): string {
  if (refund) return t.finance.refundTitle;
  return picked
    ? t.payments.mobile.recordFor.replace('{student}', studentLabel(picked.student))
    : t.payments.record;
}

export function submitLabel(pending: boolean, refund: boolean): string {
  if (pending) return t.payments.uploading;
  return refund ? t.finance.refund : t.payments.record;
}

export const currencyOptions = (packageCurrency: string): string[] => [
  ...new Set([packageCurrency, ...CURRENCY_ISOS]),
];

const isStorageError = (e: unknown) => e instanceof Error && e.name === 'StorageError';

/**
 * A storage failure (not an ApiError) is the upload; no answer at all (fetch's TypeError) may still
 * have been recorded, so it says so (a retry is safe); anything else maps through payments.error.
 */
export function uploadOrApiError(e: unknown): string {
  if (e instanceof TypeError) return t.payments.mobile.offline;
  const text = apiErrorText(e, { ...t.payments.error, ...t.finance.error });
  return text === t.common.error && isStorageError(e) ? t.payments.mobile.uploadFailed : text;
}
