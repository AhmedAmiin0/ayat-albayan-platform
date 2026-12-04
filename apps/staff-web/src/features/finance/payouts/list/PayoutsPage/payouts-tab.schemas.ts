import { z } from 'zod';

export const PAYOUTS_TABS = ['month', 'dues'] as const;
export const payoutsTabSchema = z.enum(PAYOUTS_TABS);
export type PayoutsTab = z.infer<typeof payoutsTabSchema>;

/** `?tab=`; the month statements are the default and have no `?tab=`, anything else is dropped. */
export const payoutsTabSearch = z.object({
  tab: payoutsTabSchema.optional().catch(undefined),
});
export type PayoutsTabSearch = z.infer<typeof payoutsTabSearch>;
