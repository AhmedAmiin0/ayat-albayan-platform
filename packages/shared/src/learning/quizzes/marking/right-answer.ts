import {
  shownOrders,
  type QuestionKind,
  type QuizAnswer,
  type QuizQuestion,
  type ShownAt,
} from '../questions';
import type { RightAnswer } from './marking.types';

/** Where each written item stands in the list the child sees. */
const places = (order: readonly number[] = []): number[] => order.map((_, i) => order.indexOf(i));

const RIGHT: { [K in QuestionKind]: RightAnswer<K> } = {
  choice: ({ kind, right }) => ({ kind, pick: right }),
  pairs: ({ kind }, [order]) => ({ kind, picks: places(order) }),
  order: ({ kind }, [order]) => ({ kind, picks: places(order) }),
  verse: ({ kind, gaps }, orders) => ({
    kind,
    picks: gaps.map(
      ({ word, options }, gap) => orders[gap]?.indexOf(options.indexOf(word)) ?? null,
    ),
  }),
  text: ({ kind, model }) => ({ kind, text: model }),
};

/** The full answer in the places the child saw, for the page that may show it. */
export function rightAnswer(question: QuizQuestion, at: ShownAt): QuizAnswer {
  const right = RIGHT[question.kind] as RightAnswer<QuestionKind>;
  return right(question, shownOrders(question, at));
}
