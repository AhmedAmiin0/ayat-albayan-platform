import { id } from '@ab/core';
import { crmPipelineSourceSchema } from '@ab/settings';
import { z } from 'zod';

/** A pipeline's, a stage's or a deal's name: 1 to 60 characters once trimmed; no DB check. */
export const pipelineNameSchema = z.string().trim().min(1).max(60);

export const pipelineIdParamsSchema = z.strictObject({ id: id() });

/** PUT /admin/crm/pipeline/source (settings.write). */
export const pipelineSourceBodySchema = z.strictObject({ source: crmPipelineSourceSchema });
export type PipelineSourceBody = z.infer<typeof pipelineSourceBodySchema>;

/** 200 of the source change: the source now in use; an unknown one reads as lead statuses. */
export const pipelineSourceResultSchema = z.object({
  source: crmPipelineSourceSchema.catch('lead_status'),
});

export const PIPELINE_SHIFTS = ['up', 'down'] as const;
export const pipelineShiftSchema = z.enum(PIPELINE_SHIFTS);
export type PipelineShift = z.infer<typeof pipelineShiftSchema>;

export const pipelineCreateBodySchema = z.strictObject({ name: pipelineNameSchema });
export type PipelineCreateBody = z.infer<typeof pipelineCreateBodySchema>;

/** PATCH of a pipeline or a stage: exactly one change, a name, one place up or down, or archive. */
export const pipelineUpdateBodySchema = z.union([
  z.strictObject({ name: pipelineNameSchema }),
  z.strictObject({ shift: pipelineShiftSchema }),
  z.strictObject({ archived: z.literal(true) }),
]);
export type PipelineUpdateBody = z.infer<typeof pipelineUpdateBodySchema>;

export const pipelineStageRowSchema = z.object({
  id: id(),
  name: z.string(),
  /** Only for pipeline.manage, else null. */
  open_deals: z.number().int().nonnegative().nullable(),
});

/** A live pipeline; `usable` when it has a live stage (custom needs one). */
export const pipelineRowSchema = z.object({
  id: id(),
  name: z.string(),
  usable: z.boolean(),
  stages: z.array(pipelineStageRowSchema),
});
export type PipelineRow = z.infer<typeof pipelineRowSchema>;

/** GET /crm/pipelines: every live pipeline in order, the source in use, and the manage right. */
export const pipelinesViewSchema = z.object({
  source: crmPipelineSourceSchema.catch('lead_status'),
  can_manage: z.boolean(),
  pipelines: z.array(pipelineRowSchema),
});
export type PipelinesView = z.infer<typeof pipelinesViewSchema>;

/** 201 of a new pipeline or stage; 200 of a change. */
export const pipelineSavedSchema = z.object({ id: id() });

/**
 * The refusals of custom pipelines: 409 for the first seven (name_taken: a live pipeline, or a
 * live stage of the same pipeline, already has that name), 403 contacts_required (deals without
 * contacts.read).
 */
export const PIPELINES_ERRORS = [
  'source_changed',
  'pipeline_missing',
  'stage_not_empty',
  'pipeline_not_empty',
  'pipeline_in_use',
  'stage_missing',
  'name_taken',
  'contacts_required',
] as const;
export const pipelinesErrorSchema = z.enum(PIPELINES_ERRORS);
export type PipelinesError = z.infer<typeof pipelinesErrorSchema>;

export const pipelinesRefusalSchema = z.looseObject({ code: pipelinesErrorSchema });
