import type { AnswerCheck } from './answer-fits.types';
import type { QuizAnswer } from './answer.schemas';
import { itemKey } from './item-key';
import type { QuestionPart } from './question-parts.schemas';
import type { QuestionKind, QuizQuestion } from './question.schemas';

type Picks = readonly (string | null)[];

const taken = (picks: Picks): string[] => picks.flatMap((pick) => pick ?? []);

/** One pick a place, none twice, all of them items of the question. */
const oneEach = (picks: Picks, items: readonly QuestionPart[]): boolean => {
  const [names, own] = [taken(picks), new Set(items.map(itemKey))];
  const known = names.every((name) => own.has(name));
  return known && picks.length === items.length && new Set(names).size === names.length;
};

const FITS: { [K in QuestionKind]: AnswerCheck<K> } = {
  choice: ({ choices }, { pick }) => choices.some((choice) => itemKey(choice) === pick),
  pairs: ({ pairs }, { picks }) =>
    oneEach(
      picks,
      pairs.map(({ right }) => right),
    ),
  order: ({ items }, { picks }) => oneEach(picks, items),
  verse: ({ gaps }, { picks }) =>
    picks.length === gaps.length &&
    picks.every((pick, gap) => pick === null || gaps[gap]?.options.includes(pick)),
  text: () => true,
};

/** False for an answer to an older version of the question, or a made up one. */
export function answerFits(question: QuizQuestion, answer: QuizAnswer): boolean {
  const check = FITS[question.kind] as AnswerCheck<QuestionKind>;
  return question.kind === answer.kind && check(question, answer);
}
