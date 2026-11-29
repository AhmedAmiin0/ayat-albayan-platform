import { apiErrorText } from '@/features/finance/subscriptions';
import { t } from '@ab/web-kit';

/**
 * A payment-link failure as text: its code through paymentLinks.error, else the refusals of the package
 * behind the link (salesMoney.error: duplicate_open_package, renewal_overlaps_current…), anything unknown
 * `fallback` (the generic line).
 */
export function paymentLinkErrorText(
  e: unknown,
  fallback: string = t.paymentLinks.error.generic,
): string {
  const text = apiErrorText(e, { ...t.salesMoney.error, ...t.paymentLinks.error });
  return text === t.common.error ? fallback : text;
}
