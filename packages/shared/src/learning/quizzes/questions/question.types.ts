import type { QuestionKind, QuizQuestion } from './question.schemas';

export type QuestionOf<K extends QuestionKind> = Extract<QuizQuestion, { kind: K }>;
