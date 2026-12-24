import { z } from 'zod';
import { pipelineParamsSchema } from '@/inbox/leads/pipeline';

export const INBOX_VIEWS = ['threads', 'leads', 'pipeline', 'calls'] as const;
export const inboxViewSchema = z.enum(INBOX_VIEWS);
/** The views of the conversations screen. */
export type InboxView = z.infer<typeof inboxViewSchema>;

/** `?view=` and the pipeline's picks; an unknown view is none (the first open one). */
export const inboxParamsSchema = pipelineParamsSchema.extend({
  view: inboxViewSchema.optional().catch(undefined),
});
