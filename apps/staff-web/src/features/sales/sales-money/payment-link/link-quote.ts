import { linkPrice } from '@ab/client-core';
import { minLinkAmount, type OpenUnpaidPackage, type PaymentLinkQuoteView } from '@ab/shared';

/** The price of the picked target, the discount cap and the lowest amount the link may ask. */
export function quoteNumbers(
  quote: PaymentLinkQuoteView | undefined,
  pkg: OpenUnpaidPackage | null,
) {
  const price = quote ? linkPrice(quote, pkg) : null;
  const cap = quote?.max_discount_pct ?? null;
  return { price, cap, minAmount: price ? minLinkAmount(price.reference, cap) : null };
}
