import { z } from 'zod';

export const ASSISTANT_DETAIL_TABS = ['terms', 'commissions', 'statements'] as const;
export const assistantDetailTabSchema = z.enum(ASSISTANT_DETAIL_TABS);
export type AssistantDetailTab = z.infer<typeof assistantDetailTabSchema>;
