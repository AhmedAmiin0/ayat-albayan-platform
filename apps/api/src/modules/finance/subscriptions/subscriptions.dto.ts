import type { SubscriptionPricing } from '@ab/money';
import type { QuoteQuery } from '@ab/shared';

/** The calculator inputs → one student's quote (S2 step 2): `students: 1`, country resolved. */
export function quoteQueryFor(p: SubscriptionPricing, country: string | undefined): QuoteQuery {
  return { ...p, students: 1, country };
}
