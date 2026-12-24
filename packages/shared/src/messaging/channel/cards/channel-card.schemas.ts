import { instant } from '@ab/core';
import { z } from 'zod';

// A card in the student channel (docs/72 Part 7): the lesson flow's notices, stored as
// channel_messages.card with kind 'card' and sender_role 'system'. Ids and instants only, never a
// name or phone: an app reads the rest through the lesson and resource endpoints.

export const CHANNEL_CARD_TYPES = [
  'reschedule_request',
  'reschedule_answer',
  'lesson_started',
  'lesson_ended',
  'lesson_reopened',
  'lesson_resource',
  'meeting_invite',
] as const;
export const channelCardTypeSchema = z.enum(CHANNEL_CARD_TYPES);
export type ChannelCardType = z.infer<typeof channelCardTypeSchema>;

export const LESSON_RESOURCE_KINDS = ['file', 'link', 'voice'] as const;
export const lessonResourceKindSchema = z.enum(LESSON_RESOURCE_KINDS);
export type LessonResourceKind = z.infer<typeof lessonResourceKindSchema>;

/**
 * Not strict: a field a later api adds is left out, never the whole card, so an installed build
 * keeps reading the cards it knows (an unknown type still reads as no card).
 */
const card = <T extends ChannelCardType, S extends z.ZodRawShape>(type: T, shape: S) =>
  z.object({ type: z.literal(type), ...shape });

/** The lesson's start when its room ran: a lesson moved and run again gets its own cards. */
const run = { starts_at: instant.optional() };

export const channelCardSchema = z.discriminatedUnion('type', [
  card('reschedule_request', {
    request_id: z.uuid(),
    lesson_id: z.uuid(),
    proposed_starts_at: instant,
  }),
  card('reschedule_answer', {
    request_id: z.uuid(),
    lesson_id: z.uuid(),
    accepted: z.boolean(),
    starts_at: instant,
  }),
  card('lesson_started', { lesson_id: z.uuid(), ...run, ends_at: instant }),
  /** ended_at: the end for everyone it tells of; a room reopened and ended again gets another. */
  card('lesson_ended', {
    lesson_id: z.uuid(),
    ...run,
    minutes: z.int().min(0),
    ended_at: instant.optional(),
  }),
  /** reopen_id: the lesson_room.reopened event's id, one card per reopen. */
  card('lesson_reopened', { lesson_id: z.uuid(), ...run, reopen_id: z.uuid() }),
  card('lesson_resource', {
    resource_id: z.uuid(),
    lesson_id: z.uuid(),
    kind: lessonResourceKindSchema,
  }),
  card('meeting_invite', { meeting_id: z.uuid(), starts_at: instant.nullable() }),
]);
export type ChannelCard = z.infer<typeof channelCardSchema>;

/** A stored card, or null when the row holds none or one this app does not know yet. */
export const channelCardOf = (raw: unknown): ChannelCard | null => {
  const parsed = channelCardSchema.safeParse(raw);
  return parsed.success ? parsed.data : null;
};
