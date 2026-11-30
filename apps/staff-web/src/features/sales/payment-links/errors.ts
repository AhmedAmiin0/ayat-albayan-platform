import { apiErrorText } from '@/features/finance/subscriptions';
import { t } from '@ab/web-kit';

/**
 * A payment-link failure as text: its code through paymentLinks.error, else the package's
 * refusals (salesMoney.error: duplicate_open_package…), anything unknown `fallback`.
 */
export function paymentLinkErrorText(
  e: unknown,
  fallback: string = t.paymentLinks.error.generic,
): string {
  const text = apiErrorText(e, { ...t.salesMoney.error, ...t.paymentLinks.error });
  return text === t.common.error ? fallback : text;
}
