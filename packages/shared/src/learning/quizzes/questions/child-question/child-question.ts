import type { QuestionKind, QuizQuestion } from '../question.schemas';
import type { QuestionForChild } from './child-question.schemas';
import type { ChildView, ShownAt } from './child-question.types';
import { shownOrders } from './shown-orders';

const arranged = <T>(items: readonly T[], order: readonly number[] = []): T[] =>
  order.flatMap((from) => items.slice(from, from + 1));

const VIEWS: { [K in QuestionKind]: ChildView<K> } = {
  choice: ({ kind, stem, choices }) => ({ kind, stem, choices }),
  pairs: ({ kind, stem, pairs }, [order]) => ({
    kind,
    stem,
    left: pairs.map(({ left }) => left),
    shown: arranged(
      pairs.map(({ right }) => right),
      order,
    ),
  }),
  order: ({ kind, stem, items }, [order]) => ({ kind, stem, shown: arranged(items, order) }),
  verse: ({ kind, ayah, gaps }, orders) => ({
    kind,
    ayah,
    gaps: gaps.map(({ word, options }, i) => ({ word, shown: arranged(options, orders[i]) })),
  }),
  text: ({ kind, stem }) => ({ kind, stem }),
};

export function toChildQuestion(question: QuizQuestion, at: ShownAt): QuestionForChild {
  const view = VIEWS[question.kind] as ChildView<QuestionKind>;
  return view(question, shownOrders(question, at));
}
