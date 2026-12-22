import { conversationChannelSchema, leadStatusSchema, messageDirectionSchema } from '@ab/catalog';
import { id, instant, phoneE164 } from '@ab/core';
import { z } from 'zod';
import {
  pipelineFamilySchema,
  pipelineLockSchema,
  pipelineMoveKindSchema,
  pipelineMoveReasonSchema,
  pipelineOpensSchema,
  pipelineTrialStateSchema,
} from './pipeline-moves.schemas';

/** The server's answer for one target stage: the apps show it and never judge a move. */
export const pipelineMoveSchema = z.strictObject({
  stage: leadStatusSchema,
  kind: pipelineMoveKindSchema,
  reason: pipelineMoveReasonSchema.nullable(),
  /** The trial's or the follow-up's time the words name; null when none. */
  at: instant.nullable(),
  opens: pipelineOpensSchema.nullable(),
});
export type PipelineMove = z.infer<typeof pipelineMoveSchema>;

export const pipelinePersonSchema = z.strictObject({ id: id(), name: z.string() });
export type PipelinePerson = z.infer<typeof pipelinePersonSchema>;

export const pipelineTrialSchema = z.strictObject({
  state: pipelineTrialStateSchema,
  starts_at: instant.nullable(),
  ends_at: instant.nullable(),
});
export type PipelineTrial = z.infer<typeof pipelineTrialSchema>;

export const pipelineFollowUpSchema = z.strictObject({
  at: instant.nullable(),
  paused: z.boolean(),
});

/**
 * One lead on the board. `name` is the lead's, else the family's; `phone` is null without
 * inbox.read. No child's name, no money (docs/77 «The card»).
 */
export const pipelineCardSchema = z.strictObject({
  lead_id: id(),
  stage: leadStatusSchema,
  name: z.string().nullable(),
  phone: phoneE164.nullable(),
  owner: pipelinePersonSchema.nullable(),
  channel: conversationChannelSchema,
  last_at: instant,
  goal: z.string().nullable(),
  last_preview: z.string().nullable(),
  last_direction: messageDirectionSchema.nullable(),
  last_media_mime: z.string().nullable(),
  other_number: z.boolean(),
  family: pipelineFamilySchema,
  subscribed: z.boolean(),
  trial: pipelineTrialSchema.nullable(),
  follow_up: pipelineFollowUpSchema.nullable(),
  moves: z.array(pipelineMoveSchema),
  locked: pipelineLockSchema.nullable(),
});
export type PipelineCard = z.infer<typeof pipelineCardSchema>;
