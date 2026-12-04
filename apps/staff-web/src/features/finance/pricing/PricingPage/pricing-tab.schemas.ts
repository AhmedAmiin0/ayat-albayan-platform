import { z } from 'zod';

export const PRICING_TABS = ['calculator', 'prices'] as const;
export const pricingTabSchema = z.enum(PRICING_TABS);
export type PricingTab = z.infer<typeof pricingTabSchema>;

/** `?tab=`; the calculator is the default and has no `?tab=`, anything else is dropped. */
export const pricingTabSearch = z.object({
  tab: pricingTabSchema.optional().catch(undefined),
});
export type PricingTabSearch = z.infer<typeof pricingTabSearch>;
