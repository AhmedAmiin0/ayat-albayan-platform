import { z } from 'zod';

export const ACCOUNT_TABS = ['profile', 'security', 'appearance'] as const;
export const accountTabSchema = z.enum(ACCOUNT_TABS);
export type AccountTab = z.infer<typeof accountTabSchema>;

/** `?tab=`; profile is the default and has no `?tab=`, anything else is dropped. */
export const accountTabSearch = z.object({
  tab: accountTabSchema.optional().catch(undefined),
});
export type AccountTabSearch = z.infer<typeof accountTabSearch>;
