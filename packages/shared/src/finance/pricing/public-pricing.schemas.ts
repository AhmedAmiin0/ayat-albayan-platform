import { instant } from '@ab/core';
import { z } from 'zod';

// GET /public/pricing (docs/71 Part 4): the SAR base table in the exact shape of the website's
// data/pricing.ts. The website builds against this contract; it keeps its own country divisors.

const bases = z.object({ '30': z.number(), '45': z.number(), '60': z.number() });

export const PUBLIC_TIER_IDS = ['starter', 'standard', 'premium', 'bulk'] as const;
export const publicTierId = z.enum(PUBLIC_TIER_IDS);

export const publicPricingSchema = z.object({
  version: z.int(),
  published_at: instant,
  tiers: z.array(
    z.object({
      id: publicTierId,
      sessions: z.int(),
      popular: z.literal(true).optional(),
      featured: z.literal(true).optional(),
      base: bases,
    }),
  ),
  weekly: z.object({ sessions: z.int(), minutes: z.int(), base: z.number() }),
  monthly: z.object({ sessions: z.int(), daysPerWeek: z.int(), base: bases }),
});
export type PublicPricing = z.infer<typeof publicPricingSchema>;
