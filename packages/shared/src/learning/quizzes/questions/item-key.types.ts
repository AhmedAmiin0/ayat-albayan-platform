import type { QuestionPart } from './question-parts.schemas';

export type Spelling<T extends QuestionPart['t']> = (
  part: Extract<QuestionPart, { t: T }>,
) => string;
