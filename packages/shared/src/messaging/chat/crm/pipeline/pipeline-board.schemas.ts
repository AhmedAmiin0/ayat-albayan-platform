import { leadStatusSchema } from '@ab/catalog';
import { id, instant } from '@ab/core';
import { z } from 'zod';
import { pipelineCardSchema, pipelinePersonSchema } from './pipeline-card.schemas';

/** A column shows this many cards; «عرض الكل ({n})» opens the list on its stage. */
export const PIPELINE_COLUMN_CARDS = 10;
const PIPELINE_PAGE_MAX = 100;

export const PIPELINE_SOURCES = ['lead_status'] as const;
export const pipelineSourceSchema = z.enum(PIPELINE_SOURCES);

/** «الكل», «عملائي», «بلا مسؤول» or one person; none = the role's default. */
export const PIPELINE_OWNER_WORDS = ['all', 'mine', 'none'] as const;
export const pipelineOwnerSchema = z.union([z.enum(PIPELINE_OWNER_WORDS), id()]);
export type PipelineOwner = z.infer<typeof pipelineOwnerSchema>;

export const pipelineBoardQuerySchema = z.strictObject({
  owner: pipelineOwnerSchema.optional(),
});

export const pipelineStageSchema = z.strictObject({
  stage: leadStatusSchema,
  count: z.number().int().nonnegative(),
  cards: z.array(pipelineCardSchema),
});

/**
 * GET /crm/pipeline: every stage with its count and first cards. `owner` is the filter applied;
 * `owners_shown` is false while nobody can assign (inbox and contacts both off): no filter, no
 * initial, everyone sees all.
 */
export const pipelineBoardSchema = z.strictObject({
  source: pipelineSourceSchema,
  owner: pipelineOwnerSchema,
  owners_shown: z.boolean(),
  owners: z.array(pipelinePersonSchema),
  can_move: z.boolean(),
  stages: z.array(pipelineStageSchema),
  server_now: instant,
});
export type PipelineBoard = z.infer<typeof pipelineBoardSchema>;

export const pipelineCardsQuerySchema = z.strictObject({
  stage: leadStatusSchema,
  owner: pipelineOwnerSchema.optional(),
  cursor: z.string().min(1).max(512).optional(),
  limit: z.coerce.number().int().min(1).max(PIPELINE_PAGE_MAX).default(25),
});
export type PipelineCardsQuery = z.output<typeof pipelineCardsQuerySchema>;

/** GET /crm/pipeline/cards: one keyset page of a stage, newest first. */
export const pipelineCardsPageSchema = z.strictObject({
  stage: leadStatusSchema,
  count: z.number().int().nonnegative(),
  items: z.array(pipelineCardSchema),
  next_cursor: z.string().nullable(),
  server_now: instant,
});
export type PipelineCardsPage = z.infer<typeof pipelineCardsPageSchema>;
