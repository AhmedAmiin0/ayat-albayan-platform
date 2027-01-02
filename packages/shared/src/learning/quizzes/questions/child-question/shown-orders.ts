import { chanceOf, mixedOrder, ordersOf } from '../../chance';
import type { QuestionKind, QuizQuestion } from '../question.schemas';
import type { Mixing, ShownAt } from './child-question.types';

const mixed = (count: number, chance: number): number[] =>
  mixedOrder(count, chance % ordersOf(count));

/** Any order but the written one, which would show the question already solved. */
const unsolved = (count: number, chance: number): number[] =>
  mixedOrder(count, 1 + (chance % (ordersOf(count) - 1)));

const MIXING: { [K in QuestionKind]: Mixing<K> } = {
  choice: () => [],
  pairs: ({ pairs }, { seed, no }) => [mixed(pairs.length, chanceOf(seed, no))],
  order: ({ items }, { seed, no }) => [unsolved(items.length, chanceOf(seed, no))],
  verse: ({ gaps }, { seed, no }) =>
    gaps.map(({ options }, gap) => mixed(options.length, chanceOf(seed, no, gap))),
  text: () => [],
};

/** Per mixed list: the written place of what stands at each shown place. */
export function shownOrders(question: QuizQuestion, at: ShownAt): number[][] {
  const mix = MIXING[question.kind] as Mixing<QuestionKind>;
  return mix(question, at);
}
