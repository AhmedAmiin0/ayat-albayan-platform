import { z } from 'zod';

/** What a PATCH of /crm/pipelines changes: a pipeline or one of its stages. */
export const CHANGE_TARGETS = ['pipeline', 'stage'] as const;
export const changeTargetSchema = z.enum(CHANGE_TARGETS);
export type ChangeTarget = z.infer<typeof changeTargetSchema>;
