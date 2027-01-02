import { itemKey, type QuestionKind, type QuizAnswer, type QuizQuestion } from '../questions';
import type { RightAnswer } from './marking.types';

const RIGHT: { [K in QuestionKind]: RightAnswer<K> } = {
  choice: ({ kind, choices, right }) => ({
    kind,
    pick: choices.map(itemKey)[right] ?? '',
  }),
  pairs: ({ kind, pairs }) => ({ kind, picks: pairs.map((pair) => itemKey(pair.right)) }),
  order: ({ kind, items }) => ({ kind, picks: items.map(itemKey) }),
  verse: ({ kind, gaps }) => ({ kind, picks: gaps.map(({ word }) => word) }),
  text: ({ kind, model }) => ({ kind, text: model }),
};

/** The full answer, for marking and for the page that may show it. */
export function rightAnswer(question: QuizQuestion): QuizAnswer {
  const right = RIGHT[question.kind] as RightAnswer<QuestionKind>;
  return right(question);
}
