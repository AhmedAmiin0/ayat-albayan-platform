import type { QuizItem } from '../bank';
import { answerFits, itemKey, type QuestionKind, type QuizAnswer } from '../questions';
import type { Hits } from './marking.types';

const HITS: { [K in QuestionKind]: Hits<K> } = {
  choice: ({ choices, right }, { pick }) => [choices.map(itemKey).indexOf(pick) === right],
  pairs: ({ pairs }, { picks }) => pairs.map(({ right }, i) => picks[i] === itemKey(right)),
  order: ({ items }, { picks }) => items.map((item, i) => picks[i] === itemKey(item)),
  verse: ({ gaps }, { picks }) => gaps.map(({ word }, i) => picks[i] === word),
  text: (_, { text }) => (text === '' ? [false] : null),
};

const share = (points: number, hits: readonly boolean[]): number =>
  Math.floor((points * hits.filter(Boolean).length) / hits.length);

/**
 * Quarter points of one answer; null when a person has to read it. An answer that does not fit
 * the question is worth nothing, like none at all.
 */
export function markAnswer(
  { question, points }: QuizItem,
  answer: QuizAnswer | null,
): number | null {
  if (answer === null || !answerFits(question, answer)) return 0;
  const hitsOf = HITS[question.kind] as Hits<QuestionKind>;
  const hits = hitsOf(question, answer);
  return hits === null ? null : share(points, hits);
}
