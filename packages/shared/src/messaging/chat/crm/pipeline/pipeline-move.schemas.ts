import { leadStatusSchema } from '@ab/catalog';
import { id } from '@ab/core';
import { z } from 'zod';

export const pipelineLeadParamsSchema = z.strictObject({ id: id() });

/** POST /crm/pipeline/leads/:id/move. `confirmed` only after the person saw the confirmation. */
export const pipelineMoveBodySchema = z.strictObject({
  from: leadStatusSchema,
  to: leadStatusSchema,
  confirmed: z.boolean().default(false),
});
export type PipelineMoveBody = z.output<typeof pipelineMoveBodySchema>;

/** 200: `moved` false when the lead was already in `to` (no audit row, no event). */
export const pipelineMoveResultSchema = z.strictObject({
  stage: leadStatusSchema,
  moved: z.boolean(),
});
export type PipelineMoveResult = z.infer<typeof pipelineMoveResultSchema>;

/** The codes of a refused move: 409 with `reason` or `stage`, 403 not_your_lead. */
export const PIPELINE_MOVE_ERRORS = [
  'move_refused',
  'needs_confirm',
  'stage_changed',
  'not_your_lead',
] as const;
export const pipelineMoveErrorSchema = z.enum(PIPELINE_MOVE_ERRORS);
