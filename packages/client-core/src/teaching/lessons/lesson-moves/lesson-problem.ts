import { z } from 'zod';
import { ApiError, knownApiCode } from '../../../core/http';
import { teacherLessonProblemSchema, type TeacherLessonProblem } from './lesson-problem.schemas';

/** The API's codes for these refusals (a 400's code may sit in its first issue). */
const BY_CODE = z.record(z.string(), teacherLessonProblemSchema).readonly().decode({
  conflict: 'conflict',
  lesson_started: 'lesson_started',
  date_in_past: 'date_in_past',
  proposal_decided: 'proposal_decided',
  outside_lesson_window: 'outside_lesson_window',
  invalid_transition: 'invalid_transition',
  lesson_closed: 'invalid_transition',
  request_not_found: 'request_not_found',
});

const isForbidden = (error: unknown): boolean => error instanceof ApiError && error.status === 403;

/** A refusal in the screens' words; another 403 is «forbidden», anything else «failed». */
export function teacherLessonProblem(error: unknown): TeacherLessonProblem {
  const code = knownApiCode(error, BY_CODE);
  const fallback: TeacherLessonProblem = isForbidden(error) ? 'forbidden' : 'failed';
  return code === null ? fallback : (BY_CODE[code] ?? fallback);
}
