import { subscriptionPricingSchema, type PackageId, type SubscriptionPricing } from '@ab/money';

const [tierPricing, countPricing] = subscriptionPricingSchema.options;
const tierPart = tierPricing.pick({ tier: true });
const countPart = countPricing.pick({ count: true });

/** The part of a pricing that names its lessons: a package tier or a custom count. */
export function pricingPart(p: SubscriptionPricing): { tier: PackageId } | { count: number } {
  const tier = tierPart.safeParse(p);
  return tier.success ? tier.data : countPart.parse(p);
}

/** The package tier of a pricing, or null for a custom count. */
export function pricingTier(p: SubscriptionPricing): PackageId | null {
  const tier = tierPart.safeParse(p);
  return tier.success ? tier.data.tier : null;
}
