import type { QuizItem } from '../bank';
import {
  answerFits,
  shownOrders,
  type QuestionKind,
  type QuizAnswer,
  type ShownAt,
} from '../questions';
import type { Hits } from './marking.types';

type Pick = number | null | undefined;

/** The written place of what the child picked at a shown place. */
const written = (order: readonly number[] = [], pick: Pick = null): number | undefined =>
  pick === null ? undefined : order[pick];

const HITS: { [K in QuestionKind]: Hits<K> } = {
  choice: ({ right }, { pick }) => [pick === right],
  pairs: ({ pairs }, { picks }, [order]) =>
    pairs.map((_, left) => written(order, picks[left]) === left),
  order: ({ items }, { picks }, [order]) =>
    items.map((_, place) => written(order, picks[place]) === place),
  verse: ({ gaps }, { picks }, orders) =>
    gaps.map(
      ({ word, options }, gap) => written(orders[gap], picks[gap]) === options.indexOf(word),
    ),
  text: (_, { text }) => (text === '' ? [false] : null),
};

const share = (points: number, hits: readonly boolean[]): number =>
  Math.floor((points * hits.filter(Boolean).length) / hits.length);

/**
 * Quarter points of one answer; null when a person has to read it. An answer that does not fit
 * the question (made for another version, or made up) is worth nothing, like none at all.
 */
export function markAnswer(item: QuizItem, answer: QuizAnswer | null, at: ShownAt): number | null {
  const { question, points } = item;
  if (answer === null || !answerFits(question, answer)) return 0;
  const hitsOf = HITS[question.kind] as Hits<QuestionKind>;
  const hits = hitsOf(question, answer, shownOrders(question, at));
  return hits === null ? null : share(points, hits);
}
