import { instant } from '@ab/core';
import { lessonCallDirectionSchema, lessonRingStateSchema } from '@ab/schedule';
import { z } from 'zod';

const teacherSchema = z.object({ profile_id: z.string().nullable(), display_name_ar: z.string() });
const studentSchema = z.object({
  id: z.string(),
  name: z.string(),
  tz: z.string(),
  profile_id: z.string().nullable(),
  guardian: z.object({ profile_id: z.string().nullable(), tz: z.string() }).nullable(),
});

/** A lesson_rings row with the callee's side: direction and state are text in the table. */
export const ringRowSchema = z.object({
  id: z.string(),
  lesson_id: z.string(),
  student_id: z.string(),
  direction: lessonCallDirectionSchema,
  caller_profile_id: z.string(),
  state: lessonRingStateSchema,
  created_at: instant,
  ended_at: instant.nullable(),
  ends_at: instant,
  student: studentSchema.nullable(),
  lesson: z.object({ teacher: teacherSchema.nullable() }).nullable(),
});
export type RingRow = z.infer<typeof ringRowSchema>;

/** Today's rings of one side for one student, newest first (the state's `last`). */
export const dayRingSchema = ringRowSchema.pick({
  id: true,
  state: true,
  created_at: true,
  ended_at: true,
});
export type DayRing = z.infer<typeof dayRingSchema>;
