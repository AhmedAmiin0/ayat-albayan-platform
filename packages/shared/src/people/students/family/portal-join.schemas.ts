import { id, instant, timeZone } from '@ab/core';
import { z } from 'zod';

/**
 * Where a family stands against a lesson's join window: it opens 15 minutes before the start and
 * closes at the end (docs/71 Part 3); a cancelled or moved lesson has no room at all.
 */
export const FAMILY_JOIN_STATES = ['early', 'open', 'ended', 'cancelled'] as const;
export const familyJoinStateSchema = z.enum(FAMILY_JOIN_STATES);
export type FamilyJoinState = z.infer<typeof familyJoinStateSchema>;

/**
 * GET /portal/lessons/:lessonId/join-target. `url` only while open: the lesson's stored link
 * (Google Meet), or our classroom for a platform lesson while family_meetings_in_app is on; null
 * when the lesson has no usable link. `server_now` decides the window (rule 22); `tz` is the
 * student's clock for formatting the start.
 */
export const portalJoinTargetSchema = z.object({
  lesson_id: id(),
  student_id: id(),
  tz: timeZone,
  starts_at: instant,
  ends_at: instant,
  opens_at: instant,
  state: familyJoinStateSchema,
  url: z.url({ protocol: /^https?$/ }).nullable(),
  server_now: instant,
});
export type PortalJoinTarget = z.infer<typeof portalJoinTargetSchema>;
