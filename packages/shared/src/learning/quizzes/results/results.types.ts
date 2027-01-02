import type { QuizKind } from '../bank';
import type { PointsSum } from '../points';
import type { MarkRules, QuizGrade } from '../schemes';
import type { AttemptState } from '../sitting';
import type { ResultShow } from './results.schemas';

export interface MarkedSitting {
  kind: QuizKind;
  sum: PointsSum;
  /** Answers a person still has to read. */
  waiting: number;
  rules: Pick<MarkRules, 'steps' | 'pass_pct'>;
}

export interface Outcome {
  state: AttemptState;
  grade: QuizGrade | null;
  passed: boolean | null;
}

/** A try that runs uses up her last one: `may_try_again` is false while she still sits it. */
export interface AnswersFacts {
  released: boolean;
  may_try_again: boolean;
  sitting_now: boolean;
  all_right: boolean;
  /** Somebody else of the same giving may still sit it. */
  others_may_sit: boolean;
  others_sitting_now: boolean;
}

export interface StaffResult extends PointsSum {
  grade: QuizGrade;
  passed: boolean | null;
}

export interface FamilyRules {
  show: ResultShow;
  fail_word_shown: boolean;
}
