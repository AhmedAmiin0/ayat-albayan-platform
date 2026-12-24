import type { QuizAnswer } from './answer.schemas';
import type { QuestionKind } from './question.schemas';
import type { QuestionOf } from './question.types';

export type AnswerOf<K extends QuestionKind> = Extract<QuizAnswer, { kind: K }>;

export type AnswerCheck<K extends QuestionKind> = (
  question: QuestionOf<K>,
  answer: AnswerOf<K>,
) => boolean;
