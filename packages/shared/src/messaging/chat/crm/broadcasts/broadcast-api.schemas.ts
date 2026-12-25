import { id, instant } from '@ab/core';
import { z } from 'zod';
import { broadcastAudienceSchema, broadcastParamsSchema } from './broadcast-audience.schemas';
import {
  broadcastOutcomeSchema,
  broadcastStateSchema,
  holdReasonSchema,
  leftOutReasonSchema,
  waitReasonSchema,
} from './broadcast-words.schemas';

const version = z.int().positive();
const count = z.int().nonnegative();

/** An unknown state word from a newer server reads as closed and read-only, never as running. */
const state = broadcastStateSchema.catch('done');

export const broadcastParamsIdSchema = z.strictObject({ id: id() });

/** Counts per left-out reason; a reason this build does not know is dropped, not failed. */
export const leftOutCountsSchema = z.partialRecord(leftOutReasonSchema, count).catch({});
export const outcomeCountsSchema = z.partialRecord(broadcastOutcomeSchema, count).catch({});

export const broadcastRowSchema = z.object({
  id: id(),
  name: z.string(),
  state,
  wait_reason: waitReasonSchema.nullable().catch(null),
  held_reason: holdReasonSchema.nullable().catch(null),
  template_key: z.string().nullable(),
  starts_at: instant.nullable(),
  started_at: instant.nullable(),
  finished_at: instant.nullable(),
  people_total: count.nullable(),
  outcomes: outcomeCountsSchema,
  version,
  created_at: instant,
});
export type BroadcastRow = z.infer<typeof broadcastRowSchema>;

/** The today line: campaign rows today on the sending numbers, the cap and the room left. */
export const broadcastTodaySchema = z.object({ rows: count, cap: count, room: z.int() });

export const broadcastListSchema = z.object({
  items: z.array(broadcastRowSchema),
  next_cursor: z.string().nullable(),
  today: broadcastTodaySchema,
  server_now: instant,
});
export type BroadcastList = z.infer<typeof broadcastListSchema>;

export const broadcastDetailSchema = broadcastRowSchema.extend({
  sender_key: id().nullable(),
  params: broadcastParamsSchema.catch({}),
  audience: broadcastAudienceSchema.nullable().catch(null),
  per_minute: z.int().min(1).max(20),
  day_cap: z.int().min(1).max(250),
  left_out: leftOutCountsSchema,
  tests_sent: count,
  last_test_at: instant.nullable(),
  copy_of: id().nullable(),
  server_now: instant,
});
export type BroadcastDetail = z.infer<typeof broadcastDetailSchema>;

/** The count a person confirms: preview = start = rows (rule 9). */
export const broadcastCountsSchema = z.object({ total: count, left_out: leftOutCountsSchema });
export type BroadcastCounts = z.infer<typeof broadcastCountsSchema>;

/** The sample name and the filled body only with inbox.read over everyone (rule 15). */
export const broadcastPreviewSchema = broadcastCountsSchema.extend({
  counts_only: z.boolean(),
  sample_name: z.string().nullable(),
  body: z.string().nullable(),
});
export type BroadcastPreview = z.infer<typeof broadcastPreviewSchema>;

export const broadcastTemplateSchema = z.object({
  key: z.string(),
  name: z.string(),
  body: z.string(),
  params: z.array(z.string()),
  number_ids: z.array(id()),
});
export const broadcastTemplatesSchema = z.object({ items: z.array(broadcastTemplateSchema) });
export type BroadcastTemplate = z.infer<typeof broadcastTemplateSchema>;

export const broadcastPersonSchema = z.object({
  id: id(),
  contact_id: id(),
  name: z.string().nullable(),
  outcome: broadcastOutcomeSchema.catch('stopped'),
  reason: z.string().nullable(),
  error_code: z.string().nullable(),
  sent_at: instant.nullable(),
  replied_at: instant.nullable(),
});
export type BroadcastPerson = z.infer<typeof broadcastPersonSchema>;

export const broadcastPeoplePageSchema = z.object({
  items: z.array(broadcastPersonSchema),
  next_cursor: z.string().nullable(),
  server_now: instant,
});
export type BroadcastPeoplePage = z.infer<typeof broadcastPeoplePageSchema>;

export const broadcastTaggedSchema = z.object({ added: count, skipped: count });
export const broadcastCreatedSchema = z.object({ id: id() });
export const broadcastMovedSchema = z.object({ state, version });
