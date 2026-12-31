import { id, instant } from '@ab/core';
import { z } from 'zod';

/** A meeting a family's student was invited to: the portal join's ids (docs/72 Part 7 item 8). */
export const portalMeetingRefSchema = z.object({ studentId: z.uuid(), meetingId: z.uuid() });
export type PortalMeetingRef = z.infer<typeof portalMeetingRefSchema>;

/**
 * An invited meeting that can be joined now, or the next to open today. `starts_at` is null for an
 * instant one; `opens_at` and `closes_at` are always its window.
 */
const runningMeetingSchema = z.object({
  id: id(),
  title: z.string(),
  starts_at: instant.nullable(),
  planned_end_at: instant.nullable(),
  opens_at: instant,
  closes_at: instant,
});
export type RunningMeeting = z.infer<typeof runningMeetingSchema>;

/** Not strict: an installed app must accept a field that is added later. */
export const portalRunningMeetingSchema = z.object({
  running: runningMeetingSchema.nullable(),
  /** The next window to open among the student's meetings, so a second one is not missed. */
  next_opens_at: instant.nullable(),
  server_now: instant,
});
export type PortalRunningMeeting = z.infer<typeof portalRunningMeetingSchema>;
