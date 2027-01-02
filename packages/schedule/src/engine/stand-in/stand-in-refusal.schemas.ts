import { z } from 'zod';

/** Why the office may not give a lesson to this teacher, in the order they are asked (409). */
export const STAND_IN_ERRORS = [
  'leave_decided',
  'lesson_started',
  'proposal_pending',
  'teacher_not_active',
  'test_account',
  'gender_missing',
  'gender_rule',
] as const;
export const standInErrorSchema = z.enum(STAND_IN_ERRORS);
export type StandInError = z.infer<typeof standInErrorSchema>;
