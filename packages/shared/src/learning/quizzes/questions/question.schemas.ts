import { z } from 'zod';
import { ayahOfWord } from '../../../schedule/mushaf';
import { ayahRef, wordRef } from '../primitives';
import { itemKey } from './item-key';
import { questionPart, questionText, type QuestionPart } from './question-parts.schemas';

export const questionKind = z.enum(['choice', 'pairs', 'order', 'verse', 'text']);
export type QuestionKind = z.infer<typeof questionKind>;

const stem = z.array(questionPart).max(6);
const askedStem = stem.min(1);

const twice = (names: readonly string[]): boolean => new Set(names).size < names.length;
const repeats = (items: readonly QuestionPart[]): boolean => twice(items.map(itemKey));

const choice = z
  .strictObject({
    kind: z.literal('choice'),
    stem: askedStem,
    choices: z.array(questionPart).min(2).max(5),
    right: z.int().min(0),
  })
  .refine(({ choices, right }) => right < choices.length, 'right_choice')
  .refine(({ choices }) => !repeats(choices), 'same_item');

const pair = z.strictObject({ left: questionPart, right: questionPart });
const pairs = z
  .strictObject({ kind: z.literal('pairs'), stem, pairs: z.array(pair).min(2).max(6) })
  .refine(
    (question) =>
      !repeats(question.pairs.map(({ left }) => left)) &&
      !repeats(question.pairs.map(({ right }) => right)),
    'same_item',
  );

/** `items` stand in the right order. */
const order = z
  .strictObject({ kind: z.literal('order'), stem, items: z.array(questionPart).min(3).max(7) })
  .refine(({ items }) => !repeats(items), 'same_item');

/** A hidden word and the three offered for it, all by key: no letter of the Quran is stored. */
const gap = z
  .strictObject({ word: wordRef, options: z.array(wordRef).length(3) })
  .refine(({ word, options }) => options.includes(word) && !twice(options), 'gap_options');

const verse = z
  .strictObject({ kind: z.literal('verse'), ayah: ayahRef, gaps: z.array(gap).min(1).max(3) })
  .refine(({ ayah, gaps }) => gaps.every(({ word }) => ayahOfWord(word) === ayah), 'gap_outside')
  .refine(({ gaps }) => !twice(gaps.map(({ word }) => word)), 'same_item');

/** `model` helps whoever marks; it is shown to the child only when right answers are. */
const text = z.strictObject({ kind: z.literal('text'), stem: askedStem, model: questionText });

/** A question with its right answer: for staff, the bank and the frozen version. */
export const quizQuestion = z.discriminatedUnion('kind', [choice, pairs, order, verse, text]);
export type QuizQuestion = z.infer<typeof quizQuestion>;
