import { z } from 'zod';

export const ASSISTANT_DETAIL_TABS = ['terms', 'commissions', 'statements'] as const;
export const assistantDetailTabSchema = z.enum(ASSISTANT_DETAIL_TABS);
export type AssistantDetailTab = z.infer<typeof assistantDetailTabSchema>;

/** `?tab=`; terms is the default and has no `?tab=`, anything else is dropped. */
export const assistantDetailTabSearch = z.object({
  tab: assistantDetailTabSchema.optional().catch(undefined),
});
