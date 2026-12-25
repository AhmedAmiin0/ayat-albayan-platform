import type { QuestionKind } from '../question.schemas';
import type { QuestionOf } from '../question.types';
import type { QuestionForChild } from './child-question.schemas';

/** `seed` is the attempt's and stays on the server; `no` is the question's number from 1. */
export interface ShownAt {
  seed: number;
  no: number;
}

export type Mixing<K extends QuestionKind> = (question: QuestionOf<K>, at: ShownAt) => number[][];

export type ChildView<K extends QuestionKind> = (
  question: QuestionOf<K>,
  orders: readonly number[][],
) => Extract<QuestionForChild, { kind: K }>;
