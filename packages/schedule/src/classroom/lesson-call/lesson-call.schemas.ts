import { instant } from '@ab/core';
import { z } from 'zod';

/** Who is rung: the student side by the teacher, or the teacher by the family (docs/79 §2). */
export const LESSON_CALL_DIRECTIONS = ['to_student', 'to_teacher'] as const;
export const lessonCallDirectionSchema = z.enum(LESSON_CALL_DIRECTIONS);
export type LessonCallDirection = z.infer<typeof lessonCallDirectionSchema>;

export const LESSON_RING_STATES = ['ringing', 'answered', 'declined', 'missed', 'cancelled'] as const;
export const lessonRingStateSchema = z.enum(LESSON_RING_STATES);
export type LessonRingState = z.infer<typeof lessonRingStateSchema>;

/** Why a ring may not start now; the API answers the same codes as typed issues. */
export const LESSON_CALL_REFUSALS = [
  'call_disabled',
  'call_window_closed',
  'already_in_room',
  'daily_limit',
] as const;
export const lessonCallRefusalSchema = z.enum(LESSON_CALL_REFUSALS);
export type LessonCallRefusal = z.infer<typeof lessonCallRefusalSchema>;

export const lastRingSchema = z.object({
  id: z.uuid(),
  state: lessonRingStateSchema,
  created_at: instant,
  ended_at: instant.nullable(),
});
export type LastRing = z.infer<typeof lastRingSchema>;

/** The ring button's state, decided on the server clock (`server_now`, rule 22). */
export const lessonCallStateSchema = z.object({
  server_now: instant,
  can_ring: z.boolean(),
  refusal: lessonCallRefusalSchema.nullable(),
  rings_left: z.int().min(0),
  daily_max: z.int().min(1),
  ring_seconds: z.int().min(1),
  last: lastRingSchema.nullable(),
});
export type LessonCallState = z.infer<typeof lessonCallStateSchema>;

export const ringStartedSchema = z.object({
  ring_id: z.uuid(),
  rings_left: z.int().min(0),
  ends_at: instant,
});
export type RingStarted = z.infer<typeof ringStartedSchema>;

/** The staff side names the student it rings (a group lesson has several). */
export const staffRingQuerySchema = z.object({ student: z.uuid() });
export const staffRingBodySchema = z.object({ studentId: z.uuid() });

/** The single-use token of one ring, from its push: a killed app has no session. */
export const ringTokenBodySchema = z.object({ token: z.string().min(32).max(128) });
