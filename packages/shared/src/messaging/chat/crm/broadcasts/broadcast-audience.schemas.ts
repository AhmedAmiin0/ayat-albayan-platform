import { id } from '@ab/core';
import { z } from 'zod';
import { crmContactStageSchema } from '../contacts/contracts';
import { audienceGroupSchema } from './broadcast-words.schemas';

export const BROADCAST_PEOPLE_MAX = 1000;
const tagIds = z.array(id()).max(50).default([]);

/** Ticks that widen the audience; both off by default (rule 4, rule 5). */
const includeSchema = z.strictObject({
  families: z.boolean().default(false),
  never_wrote: z.boolean().default(false),
});

const filter = z.strictObject({
  kind: z.literal('filter'),
  /** A saved view's own list (all, leads or guardians), copied at the start. */
  contact_view: z.enum(['all', 'leads', 'guardians']).default('all'),
  tags_any: tagIds,
  tags_all: tagIds,
  tags_none: tagIds,
  field: z.strictObject({ field_id: id(), value: z.string().trim().min(1).max(500) }).nullable(),
  stages: z.array(crmContactStageSchema).max(20).default([]),
});

const view = z.strictObject({ kind: z.literal('view'), view_id: id() });

const people = z.strictObject({
  kind: z.literal('people'),
  contact_ids: z
    .array(id())
    .min(1)
    .max(BROADCAST_PEOPLE_MAX)
    .refine((ids) => new Set(ids).size === ids.length, { message: 'duplicate' }),
});

const group = z.strictObject({ kind: z.literal('group'), group: audienceGroupSchema });

/**
 * One source, fixed at the start (rule 3). No «everyone» value exists: an audience that does not
 * parse is refused, never widened.
 */
export const broadcastAudienceSchema = z.strictObject({
  source: z.discriminatedUnion('kind', [filter, view, people, group]),
  include: includeSchema.default({ families: false, never_wrote: false }),
});
export type BroadcastAudience = z.output<typeof broadcastAudienceSchema>;

/** Any decimal digit of any script: Western, Arabic-Indic, Persian (rule 2). */
const DIGIT = /\p{Nd}/u;

const value = z.discriminatedUnion('source', [
  z.strictObject({ source: z.literal('first_name'), fallback: z.string().trim().min(1).max(30) }),
  z.strictObject({
    source: z.literal('text'),
    value: z
      .string()
      .trim()
      .min(1)
      .max(60)
      .refine((v) => !DIGIT.test(v), { message: 'param_has_number' }),
  }),
]);

/** Each `{{n}}` of the template takes a first name with a fallback or a fixed text. */
export const broadcastParamsSchema = z.record(z.string().regex(/^\d+$/), value);
export type BroadcastParams = z.infer<typeof broadcastParamsSchema>;
