import type { QuestionKind, QuestionOf } from '../../questions';

/** What the child saw and could pick, without what is right. */
export type ShapeOf<K extends QuestionKind> = (question: QuestionOf<K>) => string[];
