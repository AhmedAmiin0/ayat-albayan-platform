import { originalOfLink, type ChargeQuote, type SubscriptionView } from '@ab/money';
import { paymentLinkUrl, type RenewalPreviewRow } from '@ab/shared';
import { apiPublicOrigin } from '@/common/http/public-origin';
import type { FinishedPackage, Judged } from './preview.types';

/** The address in the list's texts: one glance tells that it is nobody's link. */
export const sampleUrl = (): string => paymentLinkUrl(apiPublicOrigin(), 'xxxxxxxx');

type Price = Pick<RenewalPreviewRow, 'amount' | 'currency' | 'original'>;
const NO_PRICE: Price = { amount: null, currency: null, original: null };

const priceOf = (quote: ChargeQuote): Price => ({
  amount: quote.afterDiscount,
  currency: quote.currency,
  original: originalOfLink({ charged: quote.afterDiscount, converted: quote.converted_from }),
});

/** What the family knows it paid: its own currency when the card charged another one. */
function lastPrice(
  sold: SubscriptionView,
): Pick<RenewalPreviewRow, 'last_price' | 'last_currency'> {
  const converted = sold.price_source.converted_from;
  const paid = originalOfLink({ charged: sold.price, converted }) ?? {
    amount: sold.price,
    currency: sold.currency,
  };
  return { last_price: paid.amount, last_currency: paid.currency };
}

/** One line of the list; `text` only for a package whose family would get it. */
export const previewRow = (
  ended: FinishedPackage,
  { facts, verdict, quote }: Judged,
  text: string | null,
): RenewalPreviewRow => ({
  ...ended,
  student: { id: facts.student.id, name: facts.student.name },
  verdict,
  ...lastPrice(facts.finished),
  ...(quote ? priceOf(quote) : NO_PRICE),
  text,
});
