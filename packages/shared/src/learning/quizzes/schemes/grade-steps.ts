import { reaches, type PointsSum } from '../points';
import type { GradeSteps, MarkRules, QuizGrade } from './grade-steps.schemas';

/** Used by a written quiz, which has no marking scheme, and by every ready scheme. */
export const DEFAULT_STEPS: GradeSteps = {
  excellent: 90,
  very_good: 80,
  good: 70,
  acceptable: 60,
};

/** A quiz has no pass mark; an exam copies the rules of its scheme instead. */
export const QUIZ_RULES: MarkRules = {
  steps: DEFAULT_STEPS,
  pass_pct: null,
  fail_word_shown: false,
};

const FROM_THE_TOP = ['excellent', 'very_good', 'good', 'acceptable'] as const;

export const gradeOf = (sum: PointsSum, steps: GradeSteps): QuizGrade =>
  FROM_THE_TOP.find((grade) => reaches(sum, steps[grade])) ?? 'needs_review';

/** null = the scheme asks for no pass mark, so nobody reads whether it was passed. */
export const passedOf = (sum: PointsSum, passPct: number | null): boolean | null =>
  passPct === null ? null : reaches(sum, passPct);
