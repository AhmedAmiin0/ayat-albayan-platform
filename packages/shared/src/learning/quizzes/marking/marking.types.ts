import type { AnswerOf, QuestionKind, QuestionOf, QuizAnswer } from '../questions';

/** Which parts of an answer are right; null when a person has to read it. */
export type Hits<K extends QuestionKind> = (
  question: QuestionOf<K>,
  answer: AnswerOf<K>,
  orders: readonly number[][],
) => boolean[] | null;

export type RightAnswer<K extends QuestionKind> = (
  question: QuestionOf<K>,
  orders: readonly number[][],
) => AnswerOf<K>;

/** By question number, counted from 1. */
export type AnswersByNo = Readonly<Record<number, QuizAnswer>>;

/** Quarter points per question in their order; null waits for a person. */
export type QuestionMarks = readonly (number | null)[];
