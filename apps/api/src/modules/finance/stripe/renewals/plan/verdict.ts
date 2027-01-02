import type { ChargeQuote, SubscriptionPricing, SubscriptionView } from '@ab/money';
import type { RenewalVerdict } from '@ab/shared';
import type { RenewalFacts } from '@/modules/finance/stripe/renewals/renewals.types';

/** What the facts say; never not_ready or price, which its readers add. */
export function verdictOf(_facts: RenewalFacts): RenewalVerdict {
  throw new Error('verdictOf is not built');
}

/** price when today's quote is not what the finished package cost, or was refused (null). */
export function priceVerdict(
  _finished: SubscriptionView,
  _quote: ChargeQuote | null,
): Extract<RenewalVerdict, 'send' | 'price'> {
  throw new Error('priceVerdict is not built');
}

/** The finished package as the calculator takes it; null when it is no longer sold. */
export function renewalInput(_finished: SubscriptionView): SubscriptionPricing | null {
  throw new Error('renewalInput is not built');
}
