import { leadStatusSchema } from '@ab/catalog';
import { id, instant } from '@ab/core';
import { z } from 'zod';
import { pipelineLockSchema, pipelineMoveReasonSchema } from './pipeline-moves.schemas';

export const pipelineLeadParamsSchema = z.strictObject({ id: id() });

/** POST /crm/pipeline/leads/:id/move. `confirmed` only after the person saw the confirmation. */
export const pipelineMoveBodySchema = z.strictObject({
  from: leadStatusSchema,
  to: leadStatusSchema,
  confirmed: z.boolean().default(false),
});
export type PipelineMoveBody = z.output<typeof pipelineMoveBodySchema>;

/** 200: `moved` false when the lead was already in `to` (no audit row, no event). */
export const pipelineMoveResultSchema = z.object({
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
export type PipelineMoveError = z.infer<typeof pipelineMoveErrorSchema>;

/** The body of a refused move: the stage now (stage_changed), the reason and its time, the lock. */
export const pipelineMoveRefusalSchema = z.looseObject({
  code: pipelineMoveErrorSchema,
  stage: leadStatusSchema.optional(),
  reason: pipelineMoveReasonSchema.nullable().optional(),
  at: instant.nullable().optional(),
  lock: pipelineLockSchema.optional(),
});
export type PipelineMoveRefusal = z.infer<typeof pipelineMoveRefusalSchema>;
