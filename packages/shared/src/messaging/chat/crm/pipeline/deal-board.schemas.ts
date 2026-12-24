import { conversationChannelSchema } from '@ab/catalog';
import { id, instant, phoneE164 } from '@ab/core';
import { z } from 'zod';
import { pipelineOwnerSchema } from './pipeline-board.schemas';
import { pipelinePersonSchema } from './pipeline-card.schemas';

const DEAL_PAGE_MAX = 100;

/**
 * One deal on a custom pipeline: a title, a stage and a contact. No money, no won or lost, no
 * owner of its own: `owner` is its contact's chat owner. `name` is null for a hidden or missing
 * name, `phone` null without inbox.read.
 */
export const dealCardSchema = z.strictObject({
  deal_id: id(),
  stage_id: id(),
  title: z.string(),
  contact_id: id().nullable(),
  name: z.string().nullable(),
  phone: phoneE164.nullable(),
  owner: pipelinePersonSchema.nullable(),
  channel: conversationChannelSchema.nullable(),
  last_at: instant,
});
export type DealCard = z.infer<typeof dealCardSchema>;

export const dealStageSchema = z.strictObject({
  id: id(),
  name: z.string(),
  count: z.number().int().nonnegative(),
  cards: z.array(dealCardSchema),
});
export type DealStage = z.infer<typeof dealStageSchema>;

export const pipelineRefSchema = z.strictObject({ id: id(), name: z.string() });
export type PipelineRef = z.infer<typeof pipelineRefSchema>;

/** none = the first usable pipeline; an unknown one too. */
export const dealBoardQuerySchema = z.strictObject({
  pipeline: id().optional(),
  owner: pipelineOwnerSchema.optional(),
});
export type DealBoardQuery = z.infer<typeof dealBoardQuerySchema>;

/** GET /crm/pipeline/custom: the chosen pipeline's stages with counts and first deals. */
export const dealBoardSchema = z.strictObject({
  source: z.literal('custom'),
  pipeline: pipelineRefSchema,
  pipelines: z.array(pipelineRefSchema),
  owner: pipelineOwnerSchema,
  owners_shown: z.boolean(),
  owners: z.array(pipelinePersonSchema),
  can_move: z.boolean(),
  stages: z.array(dealStageSchema),
  server_now: instant,
});
export type DealBoard = z.infer<typeof dealBoardSchema>;

export const dealCardsQuerySchema = z.strictObject({
  pipeline: id(),
  stage: id(),
  owner: pipelineOwnerSchema.optional(),
  cursor: z.string().min(1).max(512).optional(),
  limit: z.coerce.number().int().min(1).max(DEAL_PAGE_MAX).default(25),
});
export type DealCardsQuery = z.output<typeof dealCardsQuerySchema>;

/** GET /crm/pipeline/custom/cards: one keyset page of a stage, newest first. */
export const dealCardsPageSchema = z.strictObject({
  stage: id(),
  count: z.number().int().nonnegative(),
  items: z.array(dealCardSchema),
  next_cursor: z.string().nullable(),
  server_now: instant,
});
export type DealCardsPage = z.infer<typeof dealCardsPageSchema>;

/** GET /crm/pipeline/deals?conversation=: the chat's contact's deals, for the contact panel. */
export const dealsOfChatQuerySchema = z.strictObject({ conversation: id() });

export const dealOfChatSchema = z.strictObject({
  deal_id: id(),
  pipeline: pipelineRefSchema,
  stage: pipelineRefSchema,
  title: z.string(),
  owner: pipelinePersonSchema.nullable(),
});
export type DealOfChat = z.infer<typeof dealOfChatSchema>;

export const dealsOfChatSchema = z.strictObject({
  items: z.array(dealOfChatSchema),
  server_now: instant,
});
export type DealsOfChat = z.infer<typeof dealsOfChatSchema>;

/** GET /crm/pipeline/contacts?q=: contacts the viewer may see, for the deal dialog. */
export const dealContactsQuerySchema = z.strictObject({ q: z.string().trim().max(80).default('') });

export const dealContactSchema = z.strictObject({
  id: id(),
  name: z.string().nullable(),
  phone: phoneE164.nullable(),
});
export type DealContact = z.infer<typeof dealContactSchema>;

export const dealContactsSchema = z.strictObject({ items: z.array(dealContactSchema) });
