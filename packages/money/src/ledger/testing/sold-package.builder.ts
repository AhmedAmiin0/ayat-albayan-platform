import { subscriptionCreateSchema } from '../schemas';
import type { SubscriptionPricing } from '../subscription-pricing.schemas';
import type { SubscriptionView } from '../subscription-view.schemas';
import { TIER_PACKAGE_SIZE } from '../usage/tiers';
import type { QuoteResponse } from '../../pricing/quote';

const sold = subscriptionCreateSchema
  .pick({
    pricing: true,
    startsOn: true,
    customPrice: true,
    expectedPrice: true,
    lessonsUsedBefore: true,
  })
  .partial({ startsOn: true });

function sizeOf(pricing: SubscriptionPricing) {
  if ('count' in pricing) return { package: null, lessons_total: pricing.count };
  const size = TIER_PACKAGE_SIZE[pricing.tier];
  return { package: size, lessons_total: Number(size) };
}

type Terms = 'status' | 'package' | 'duration' | 'lessons_total' | 'price' | 'starts_on' | 'paid';
type Sold = Pick<SubscriptionView, Terms | 'lessons_used_before'>;
type Priced = Pick<QuoteResponse, 'discount' | 'afterDiscount'>;

const lessPercent = (price: number, discount: number) => (price * (100 - discount)) / 100;

/** What the API quotes for `body`, from a `quote` without a discount. */
export function quotedFor<TQuote extends Priced>(body: unknown, quote: TQuote): TQuote {
  const { discount } = sold.parse(body).pricing;
  return { ...quote, discount, afterDiscount: lessPercent(quote.afterDiscount, discount) };
}

/**
 * What the API stores for the body of a create, admin or sales: `server` holds what that body may
 * leave to it, the price without a discount and the first day.
 */
export function soldPackage(
  body: unknown,
  server: Pick<SubscriptionView, 'price' | 'starts_on'>,
): Sold {
  const { pricing, startsOn, customPrice, expectedPrice, lessonsUsedBefore = 0 } = sold.parse(body);
  return {
    status: 'unpaid',
    ...sizeOf(pricing),
    duration: pricing.duration,
    price: customPrice ?? expectedPrice ?? lessPercent(server.price, pricing.discount),
    starts_on: startsOn ?? server.starts_on,
    paid: 0,
    lessons_used_before: lessonsUsedBefore,
  };
}
