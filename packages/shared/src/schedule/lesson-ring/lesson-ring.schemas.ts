import { id, instant } from '@ab/core';
import { z } from 'zod';

// The ring from the lesson room (docs/76 §9): the caller's state, a ring, the callee's call view
// and answer. Times are the server's instants; clients only format them and run UI timers.

export const RING_DIRECTIONS = ['teacher_to_family', 'family_to_teacher'] as const;
export const ringDirectionSchema = z.enum(RING_DIRECTIONS);
export type RingDirection = z.infer<typeof ringDirectionSchema>;

export const RING_ANSWERS = ['joined', 'declined'] as const;
export const ringAnswerSchema = z.enum(RING_ANSWERS);
export type RingAnswer = z.infer<typeof ringAnswerSchema>;

export const RING_STATUSES = ['ringing', 'joined', 'declined', 'missed'] as const;
export const ringStatusSchema = z.enum(RING_STATUSES);
export type RingStatus = z.infer<typeof ringStatusSchema>;

/** Why no ring may start now, in the order the server checks them (docs/76 §9.3). */
export const RING_REFUSALS = [
  'ring_off',
  'outside_window',
  'not_platform',
  'group_lesson',
  'no_callee',
  'callee_in_room',
  'already_ringing',
  'ring_limit',
] as const;
export const ringRefusalSchema = z.enum(RING_REFUSALS);
export type RingRefusal = z.infer<typeof ringRefusalSchema>;

export const ringViewSchema = z.strictObject({
  id: id(),
  status: ringStatusSchema,
  expires_at: instant,
});
export type RingView = z.infer<typeof ringViewSchema>;

/**
 * One person the caller may ring: the student on the teacher's side (with the code), the teacher
 * on the family's (code null). `last` is this pair's latest ring.
 */
export const ringCalleeSchema = z.strictObject({
  student_id: id(),
  name: z.string(),
  code: z.string().nullable(),
  left: z.number().int().min(0).max(2),
  last: ringViewSchema.nullable(),
  refusal: ringRefusalSchema.nullable(),
});
export type RingCallee = z.infer<typeof ringCalleeSchema>;

/** starts_at / ends_at: the client re-reads once at each window edge (no row changes there). */
export const ringStateSchema = z.strictObject({
  server_now: instant,
  starts_at: instant,
  ends_at: instant,
  callees: z.array(ringCalleeSchema),
});
export type RingState = z.infer<typeof ringStateSchema>;

export const teacherRingBodySchema = z.strictObject({ studentId: id() });
export type TeacherRingBody = z.infer<typeof teacherRingBodySchema>;

export const ringStartedSchema = z.strictObject({
  server_now: instant,
  ring: ringViewSchema,
  left: z.number().int().min(0).max(1),
});
export type RingStarted = z.infer<typeof ringStartedSchema>;

/** What the callee's call screen shows: the caller's name and the lesson's own time. */
export const ringCallSchema = z.strictObject({
  id: id(),
  lesson_id: id(),
  student_id: id(),
  direction: ringDirectionSchema,
  caller_name: z.string(),
  student_code: z.string().nullable(),
  starts_at: instant,
  ends_at: instant,
  status: ringStatusSchema,
  expires_at: instant,
  server_now: instant,
});
export type RingCall = z.infer<typeof ringCallSchema>;

export const ringAnswerBodySchema = z.strictObject({ answer: ringAnswerSchema });
export type RingAnswerBody = z.infer<typeof ringAnswerBodySchema>;

export const ringAnsweredSchema = z.strictObject({ status: ringStatusSchema });
export type RingAnswered = z.infer<typeof ringAnsweredSchema>;

/** A ring push's data (ids only, docs/76 §9.4); the kind tells it from every other push. */
export const ringPushDataSchema = z.object({
  kind: z.literal('lesson_ring_call'),
  ringId: id(),
  lessonId: id(),
  studentId: id(),
});
export type RingPushData = z.infer<typeof ringPushDataSchema>;
