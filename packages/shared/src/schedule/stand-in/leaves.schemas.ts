import { id, instant, timeZone } from '@ab/core';
import { z } from 'zod';

/**
 * What the office may do with a lesson inside a leave. `stand_in` and `move` are sent as a
 * reschedule of that one lesson, `cancel` as a cancel, `keep` as keep-in-leave.
 */
export const LEAVE_CHOICES = ['stand_in', 'move', 'cancel', 'keep'] as const;
export const leaveChoiceSchema = z.enum(LEAVE_CHOICES);
export type LeaveChoice = z.infer<typeof leaveChoiceSchema>;

/** A leave that still has open lessons; the kind and reason of a leave are never here. */
export const leaveWithLessonsSchema = z.object({
  time_off_id: id(),
  /** `tz`: the zone the days were entered in; without it a client shows them in its own. */
  teacher: z.object({ id: id(), name: z.string(), tz: timeZone.optional() }),
  starts_at: instant,
  ends_at: instant,
  left: z.int().min(1),
  /** Its first open lesson; past when nobody answered it in time. */
  next: instant,
});
export type LeaveWithLessons = z.infer<typeof leaveWithLessonsSchema>;

/** GET /lessons/in-leave: by the next lesson; `left` counts the lessons of all of them. */
export const leavesWithLessonsSchema = z.object({
  server_now: instant,
  left: z.int().min(0),
  leaves: z.array(leaveWithLessonsSchema),
});
export type LeavesWithLessons = z.infer<typeof leavesWithLessonsSchema>;

/**
 * POST /lessons/:id/keep-in-leave, «as usual»: the lesson is asked about no more. The hour is the
 * one the sender saw: 409 `stale_time` when the lesson has another one by now.
 */
export const keepInLeaveSchema = z.object({
  time_off_id: id(),
  expected_starts_at: instant.optional(),
});
export type KeepInLeave = z.infer<typeof keepInLeaveSchema>;

/** `told` as in the answer of a cancel (LessonView); absent when the sender named no hour. */
export const keptInLeaveSchema = z.object({ told: z.boolean().optional() });
export type KeptInLeave = z.infer<typeof keptInLeaveSchema>;

export const touchedLessonsQuerySchema = z
  .object({ from: instant, to: instant })
  .refine(({ from, to }) => Date.parse(from) < Date.parse(to), {
    message: 'end_before_start',
    path: ['to'],
  });
export type TouchedLessonsQuery = z.infer<typeof touchedLessonsQuerySchema>;

/** The booked lessons a day off would touch, read before it is saved. */
export const touchedLessonsSchema = z.object({
  server_now: instant,
  lessons: z.array(
    z.object({
      id: id(),
      starts_at: instant,
      ends_at: instant,
      students: z.array(z.object({ id: id(), name: z.string() })),
    }),
  ),
  /** How many more the weekly rules will still make inside those days. */
  later: z.int().min(0),
  /** How many of those days' lessons a stand-in already holds: these stay with the stand-in. */
  stand_ins: z.int().min(0),
});
export type TouchedLessons = z.infer<typeof touchedLessonsSchema>;
