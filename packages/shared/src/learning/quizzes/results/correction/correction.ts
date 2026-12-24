import type { QuizBody, QuizItem } from '../../bank';
import type { PointsSum } from '../../points';
import { itemKey, type QuestionKind, type QuestionPart } from '../../questions';
import type { CorrectionRefusal } from '../results.schemas';
import type { ShapeOf } from './correction.types';

const setOf = (items: readonly QuestionPart[]): string[] => items.map(itemKey).sort();

const SHAPES: { [K in QuestionKind]: ShapeOf<K> } = {
  choice: ({ choices }) => setOf(choices),
  pairs: ({ pairs }) => [
    ...pairs.map(({ left }) => itemKey(left)),
    ...setOf(pairs.map(({ right }) => right)),
  ],
  order: ({ items }) => setOf(items),
  verse: ({ gaps }) => gaps.flatMap(({ word, options }) => [word, ...[...options].sort()]),
  text: () => [],
};

const shapeOf = ({ question, points }: QuizItem): string => {
  const shape = SHAPES[question.kind] as ShapeOf<QuestionKind>;
  return [question.kind, points, ...shape(question)].join('|');
};

const shapesOf = ({ questions }: QuizBody): string => questions.map(shapeOf).join('\n');

/**
 * A given quiz may be corrected only in what is right. With another number of questions, other
 * choices or other points the answers already made would mean something else.
 */
export const correctionRefusal = (before: QuizBody, after: QuizBody): CorrectionRefusal | null =>
  shapesOf(before) === shapesOf(after) ? null : 'questions_changed';

const loses = (old: PointsSum, fresh: PointsSum): boolean =>
  fresh.points * old.out_of < old.points * fresh.out_of;

/** The sum that counts from now on; with `nobodyLoses` the old one stays where it was higher. */
export const afterCorrection = (
  old: PointsSum,
  fresh: PointsSum,
  nobodyLoses: boolean,
): PointsSum => (nobodyLoses && loses(old, fresh) ? old : fresh);
