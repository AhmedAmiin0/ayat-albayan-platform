import { id } from '@ab/core';
import { z } from 'zod';
import { pipelineNameSchema } from './pipelines.schemas';

/** POST /crm/pipeline/deals. Creates no lead and sends nothing. */
export const dealCreateBodySchema = z.strictObject({
  pipeline_id: id(),
  stage_id: id(),
  contact_id: id(),
  title: pipelineNameSchema,
});
export type DealCreateBody = z.infer<typeof dealCreateBodySchema>;

/** PATCH /crm/pipeline/deals/:id: a new title or archive, one at a time. */
export const dealUpdateBodySchema = z.union([
  z.strictObject({ title: pipelineNameSchema }),
  z.strictObject({ archived: z.literal(true) }),
]);
export type DealUpdateBody = z.infer<typeof dealUpdateBodySchema>;

/** POST /crm/pipeline/deals/:id/move: free within the deal's pipeline. */
export const dealMoveBodySchema = z.strictObject({ from: id(), to: id() });
export type DealMoveBody = z.infer<typeof dealMoveBodySchema>;

/** 200 of a create or a move: `moved` false when the deal was already there. */
export const dealWriteResultSchema = z.strictObject({
  deal_id: id(),
  stage_id: id(),
  moved: z.boolean(),
});
export type DealWriteResult = z.infer<typeof dealWriteResultSchema>;

/** 409 stage_changed of a deal move carries the stage it is in now. */
export const dealRefusalSchema = z.looseObject({
  code: z.literal('stage_changed'),
  stage: id(),
});
