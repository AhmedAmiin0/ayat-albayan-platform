import { id, instant } from '@ab/core';
import { z } from 'zod';
import { broadcastAudienceSchema, broadcastParamsSchema } from './broadcast-audience.schemas';
import {
  broadcastOutcomeSchema,
  broadcastStateSchema,
  leftOutReasonSchema,
} from './broadcast-words.schemas';

const version = z.int().positive();
const count = z.int().nonnegative();

export const broadcastPeopleQuerySchema = z.strictObject({
  outcome: broadcastOutcomeSchema.optional(),
  cursor: z.string().min(1).max(512).optional(),
});

export const broadcastListQuerySchema = z.strictObject({
  state: broadcastStateSchema.optional(),
  cursor: z.string().min(1).max(512).optional(),
});

/** POST /crm/broadcasts: an empty draft, a draft of picked people, or a copy. */
export const broadcastCreateSchema = z.strictObject({
  contact_ids: z.array(id()).min(1).max(1000).optional(),
  copy_of: id().optional(),
});
export type BroadcastCreate = z.infer<typeof broadcastCreateSchema>;

export const broadcastDraftPatchSchema = z.strictObject({
  version,
  name: z.string().trim().min(1).max(80).optional(),
  sender_key: id().nullable().optional(),
  template_key: z.string().min(1).max(200).nullable().optional(),
  params: broadcastParamsSchema.optional(),
  audience: broadcastAudienceSchema.nullable().optional(),
  per_minute: z.int().min(1).max(20).optional(),
  day_cap: z.int().min(1).max(250).optional(),
});
export type BroadcastDraftPatch = z.infer<typeof broadcastDraftPatchSchema>;

export const broadcastStartSchema = z.strictObject({
  version,
  seen: z.strictObject({ total: count, left_out: z.partialRecord(leftOutReasonSchema, count) }),
  starts_at: instant.optional(),
});
export type BroadcastStart = z.infer<typeof broadcastStartSchema>;

export const broadcastMoveSchema = z.strictObject({
  from: broadcastStateSchema,
  to: broadcastStateSchema,
  version,
});
export type BroadcastMove = z.infer<typeof broadcastMoveSchema>;

export const broadcastTagSchema = z.strictObject({ tag_id: id(), who: broadcastOutcomeSchema });
export const dailyLimitSchema = z.strictObject({
  limit: z.int().min(250).max(1_000_000).nullable(),
});
