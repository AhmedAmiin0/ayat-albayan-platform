import { toCents } from '@ab/core';
import {
  originalOfLink,
  subscriptionPricingSchema,
  type ChargeQuote,
  type OriginalAmount as Amount,
  type RenewalPricing,
  type SubscriptionPricing,
  type SubscriptionView,
} from '@ab/money';
import { salesRenewal, type RenewalVerdict } from '@ab/shared';

const present = (amounts: readonly (Amount | null)[]): Amount[] =>
  amounts.filter((a) => a !== null);

/** What the family paid, and the amount it was converted from when a card link charged riyals. */
function paidAmounts({ price, currency, price_source }: SubscriptionView): Amount[] {
  const original = originalOfLink({ charged: price, converted: price_source.converted_from });
  return present([{ amount: price, currency }, original]);
}

function quotedAmounts({ afterDiscount, currency, converted_from }: ChargeQuote): Amount[] {
  const from = converted_from?.quote;
  const original = from ? { amount: from.afterDiscount, currency: from.currency } : null;
  return present([{ amount: afterDiscount, currency }, original]);
}

const sameAmount = (a: Amount) => (b: Amount) =>
  a.currency === b.currency && toCents(a.amount) === toCents(b.amount);

function isSame(finished: SubscriptionView, quote: ChargeQuote): boolean {
  const quoted = quotedAmounts(quote);
  return (
    finished.lessons_total === quote.lessons &&
    finished.duration === quote.duration &&
    paidAmounts(finished).some((paid) => quoted.some(sameAmount(paid)))
  );
}

/** price when today's quote is not what the finished package cost, or was refused (null). */
export const priceVerdict = (
  finished: SubscriptionView,
  quote: ChargeQuote | null,
): Extract<RenewalVerdict, 'send' | 'price'> =>
  quote && isSame(finished, quote) ? 'send' : 'price';

/** The calculator's words for a seed: a size or a count, and no country for the guardian's own. */
const asked = ({ pkg, count, country, ...rest }: RenewalPricing) => ({
  ...rest,
  ...(pkg === 'custom' ? { count } : { tier: pkg }),
  ...(country && { country }),
});

/** The finished package as the calculator takes it; null when it is no longer sold. */
export function renewalInput(finished: SubscriptionView): SubscriptionPricing | null {
  const at = { status: 'active', remaining: 0, threshold: 0 } as const;
  const { renewal } = salesRenewal({ ...at, packages: [finished] });
  return subscriptionPricingSchema.safeParse(asked(renewal)).data ?? null;
}
