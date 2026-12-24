import { GRADES } from '@ab/catalog';
import { z } from 'zod';

export const quizGrade = z.enum(GRADES);
export type QuizGrade = z.infer<typeof quizGrade>;

export const percent = z.int().min(1).max(100);

const falls = (steps: readonly number[]): boolean =>
  steps.every((step, i) => i === 0 || step < (steps[i - 1] ?? 0));

/** The lowest percentage of each word; under the last one the word is `needs_review`. */
export const gradeSteps = z
  .strictObject({ excellent: percent, very_good: percent, good: percent, acceptable: percent })
  .refine((s) => falls([s.excellent, s.very_good, s.good, s.acceptable]), 'steps_fall');
export type GradeSteps = z.infer<typeof gradeSteps>;
