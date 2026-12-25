import { z } from 'zod';
import { quizKind } from '../bank';
import { gradeOf, passedOf } from '../schemes';
import { attemptState } from '../sitting';
import type { SittingKind } from './results.schemas';
import type { AnswersFacts, MarkedSitting, Outcome } from './results.types';

/** A quiz tells its result by itself; an exam waits for the teacher, child by child. */
const DONE = z
  .record(quizKind, attemptState)
  .readonly()
  .decode({ quiz: 'released', exam: 'marked' });

export const outcomeOf = ({ kind, sum, waiting, rules }: MarkedSitting): Outcome =>
  waiting > 0
    ? { state: 'waiting', grade: null, passed: null }
    : {
        state: DONE[kind],
        grade: gradeOf(sum, rules.steps),
        passed: passedOf(sum, rules.pass_pct),
      };

const SHOWN: Readonly<Record<SittingKind, (facts: AnswersFacts) => boolean>> = {
  quiz: ({ may_try_again: again, all_right: allRight }) => allRight || !again,
  written: ({ may_try_again: again, others_may_sit: others }) => !again && !others,
  oral: () => true,
};

/** May the child and the family see the right answers now? */
export const answersShown = (kind: SittingKind, facts: AnswersFacts): boolean =>
  facts.released && SHOWN[kind](facts);
