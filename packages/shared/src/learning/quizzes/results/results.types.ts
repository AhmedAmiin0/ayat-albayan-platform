import type { PointsSum } from '../points';
import type { GradeSteps, QuizGrade } from '../schemes';
import type { AttemptState } from '../sitting';
import type { ResultShow } from './results.schemas';

export interface MarkedSitting {
  kind: 'quiz' | 'exam';
  sum: PointsSum;
  /** Answers a person still has to read. */
  waiting: number;
  rules: { steps: GradeSteps; pass_pct: number | null };
}

export interface Outcome {
  state: AttemptState;
  grade: QuizGrade | null;
  passed: boolean | null;
}

export type SittingKind = 'quiz' | 'written' | 'oral';

export interface AnswersFacts {
  released: boolean;
  may_try_again: boolean;
  all_right: boolean;
  /** Somebody else of the same giving may still sit it. */
  others_may_sit: boolean;
}

export interface StaffResult extends PointsSum {
  grade: QuizGrade;
  passed: boolean | null;
}

export interface FamilyRules {
  show: ResultShow;
  fail_word_shown: boolean;
}
