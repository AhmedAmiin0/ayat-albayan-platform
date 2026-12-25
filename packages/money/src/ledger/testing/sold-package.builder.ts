import { subscriptionCreateSchema } from '../schemas';
import type { SubscriptionPricing } from '../subscription-pricing.schemas';
import type { SubscriptionView } from '../subscription-view.schemas';
import { TIER_PACKAGE_SIZE } from '../usage/tiers';

const sold = subscriptionCreateSchema
  .pick({ pricing: true, startsOn: true, customPrice: true, expectedPrice: true })
  .partial({ startsOn: true });

function sizeOf(pricing: SubscriptionPricing) {
  if ('count' in pricing) return { package: null, lessons_total: pricing.count };
  const size = TIER_PACKAGE_SIZE[pricing.tier];
  return { package: size, lessons_total: Number(size) };
}

type Terms = 'status' | 'package' | 'duration' | 'lessons_total' | 'price' | 'starts_on' | 'paid';

/**
 * What the API stores for the body of a create, admin or sales: `server` holds what that body may
 * leave to it, the quoted price and the first day.
 */
export function soldPackage(
  body: unknown,
  server: Pick<SubscriptionView, 'price' | 'starts_on'>,
): Pick<SubscriptionView, Terms> {
  const { pricing, startsOn, customPrice, expectedPrice } = sold.parse(body);
  return {
    status: 'unpaid',
    ...sizeOf(pricing),
    duration: pricing.duration,
    price: customPrice ?? expectedPrice ?? server.price,
    starts_on: startsOn ?? server.starts_on,
    paid: 0,
  };
}
