import { z } from 'zod';

export const FEEDBACK_TABS = ['responses', 'teachers'] as const;
export const feedbackTabSchema = z.enum(FEEDBACK_TABS);
export type FeedbackTab = z.infer<typeof feedbackTabSchema>;

/** `?tab=`; the responses are the default and have no `?tab=`, anything else is dropped. */
export const feedbackTabSearch = z.object({
  tab: feedbackTabSchema.optional().catch(undefined),
});
export type FeedbackTabSearch = z.infer<typeof feedbackTabSearch>;
