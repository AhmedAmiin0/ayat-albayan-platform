import type { AnswerCheck } from './answer-fits.types';
import type { QuizAnswer } from './answer.schemas';
import type { QuestionKind, QuizQuestion } from './question.schemas';

type Picks = readonly (number | null)[];

const OPTIONS = 3;

const taken = (picks: Picks): number[] => picks.flatMap((pick) => pick ?? []);
const inside = (picks: Picks, count: number): boolean => taken(picks).every((pick) => pick < count);
const once = (picks: Picks): boolean => new Set(taken(picks)).size === taken(picks).length;
const oneEach = (picks: Picks, count: number): boolean =>
  picks.length === count && inside(picks, count) && once(picks);

const FITS: { [K in QuestionKind]: AnswerCheck<K> } = {
  choice: ({ choices }, { pick }) => pick < choices.length,
  pairs: ({ pairs }, { picks }) => oneEach(picks, pairs.length),
  order: ({ items }, { picks }) => oneEach(picks, items.length),
  verse: ({ gaps }, { picks }) => picks.length === gaps.length && inside(picks, OPTIONS),
  text: () => true,
};

/** An answer from an older version of a question, or a made up one, may point past its lists. */
export function answerFits(question: QuizQuestion, answer: QuizAnswer): boolean {
  const check = FITS[question.kind] as AnswerCheck<QuestionKind>;
  return question.kind === answer.kind && check(question, answer);
}
