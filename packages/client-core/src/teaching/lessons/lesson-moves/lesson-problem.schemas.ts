import { z } from 'zod';

/** Why a teacher's move, cancel, answer or join was refused, as the screens say it. */
export const TEACHER_LESSON_PROBLEMS = [
  'conflict',
  'lesson_started',
  'date_in_past',
  'proposal_decided',
  'outside_lesson_window',
  'invalid_transition',
  'request_not_found',
  'forbidden',
  'failed',
] as const;
export const teacherLessonProblemSchema = z.enum(TEACHER_LESSON_PROBLEMS);
export type TeacherLessonProblem = z.infer<typeof teacherLessonProblemSchema>;
