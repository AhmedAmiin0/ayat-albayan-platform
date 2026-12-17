import { instant } from '@ab/core';
import { z } from 'zod';
import { moveReasonSchema } from '../../schemas';

/**
 * POST /teachers/me/lessons/:id/reschedule (docs/72 Part 7 item 1): one occurrence of her own
 * lesson, same teacher, never over a clash. Strict, so a teacherId or an override is a 400.
 */
export const teacherRescheduleSchema = z.strictObject({
  startsAt: instant,
  reason: moveReasonSchema,
});
export type TeacherRescheduleRequest = z.infer<typeof teacherRescheduleSchema>;

/** Why a teacher may not move or cancel a lesson now. */
export const TEACHER_CHANGE_REFUSALS = ['closed', 'started'] as const;
export const teacherChangeRefusalSchema = z.enum(TEACHER_CHANGE_REFUSALS);
export type TeacherChangeRefusal = z.infer<typeof teacherChangeRefusalSchema>;
