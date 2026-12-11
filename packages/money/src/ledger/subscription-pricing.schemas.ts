import { z } from 'zod';
import {
  CUSTOM_COUNT_MAX,
  CUSTOM_COUNT_MIN,
  DEFAULT_DURATION,
  DISCOUNT_MAX,
  PACKAGE_IDS,
  PRICING_DURATIONS,
  WEEKLY,
  WEEKLY_DURATIONS,
} from '../pricing';

const pricingBase = {
  /** ISO 3166 alpha-2; omitted → the guardian's country; not a site country → USD (docs/08 §1). */
  country: z
    .string()
    .regex(/^[A-Za-z]{2}$/)
    .transform((c) => c.toUpperCase())
    .optional(),
  /** Percent, 0–100: the calculator's pills or its free field. */
  discount: z.number().min(0).max(DISCOUNT_MAX).default(0),
};
const tierDuration = z.literal(PRICING_DURATIONS).default(DEFAULT_DURATION);

/**
 * The calculator inputs for ONE student (a family buys one subscription per child). Only weekly
 * has a 90-minute lesson, and opens on it (docs/08 §2).
 */
export const subscriptionPricingSchema = z.xor([
  z.object({
    ...pricingBase,
    tier: z.literal(WEEKLY.id),
    duration: z.literal(WEEKLY_DURATIONS).default(WEEKLY.duration),
  }),
  z.object({
    ...pricingBase,
    tier: z.enum(PACKAGE_IDS).exclude([WEEKLY.id]),
    duration: tierDuration,
  }),
  z.object({
    ...pricingBase,
    count: z.int().min(CUSTOM_COUNT_MIN).max(CUSTOM_COUNT_MAX),
    duration: tierDuration,
  }),
]);
export type SubscriptionPricing = z.output<typeof subscriptionPricingSchema>;
