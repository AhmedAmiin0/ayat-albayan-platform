import { id } from '@ab/core';
import { z } from 'zod';
import { markKind } from '../../reports';
import {
  BAND_OFF_PAGE,
  bandColor,
  bandHeight,
  bandWidth,
  fitsPage,
  pageUnit,
} from './band.schemas';
import { bookPageSchema, bookVersionSchema } from './books.schemas';
import { verseHalf, verseNumber, wordIndex } from './word.schemas';

/** One lesson's book marks in one save. */
export const PAGE_MARKS_MAX = 500;
export const PAGE_MARK_NOTE_MAX = 200;

/** A saved mark is a ring of docs/73's kinds or a highlighter band (docs/78 Part 1). */
export const pageMarkKind = z.enum([...markKind.options, 'highlight']);
export type PageMarkKind = z.infer<typeof pageMarkKind>;

const onBook = {
  id: z.uuid(),
  book_id: z.uuid(),
  book_version: bookVersionSchema,
  page: bookPageSchema,
};
const placed = { ...onBook, x: pageUnit, y: pageUnit };
const note = z.string().trim().min(1).max(PAGE_MARK_NOTE_MAX).optional();

/** `id` is the room's mark id, so a repeated batch saves it once; x, y a ring's centre. */
const ringInput = z.strictObject({
  ...placed,
  kind: markKind,
  note,
});

/** A word of a typed book, optionally one of its letters (docs/74 Phase 2): no x or y. */
export const wordMarkInputSchema = z.strictObject({
  ...onBook,
  kind: markKind,
  note,
  verse: verseNumber,
  half: verseHalf,
  word: wordIndex,
  letter: wordIndex.optional(),
});

/** x, y a band's top-left corner. */
const bandInput = z
  .strictObject({
    ...placed,
    kind: z.literal('highlight'),
    w: bandWidth,
    h: bandHeight,
    color: bandColor,
  })
  .refine(fitsPage, BAND_OFF_PAGE);

/** Each shape is strict, so a mark is a ring, a band or a word, never two at once. */
export type WordMarkInput = z.infer<typeof wordMarkInputSchema>;

export const pageMarkInputSchema = z.union([ringInput, bandInput, wordMarkInputSchema]);
export type PageMarkInput = z.infer<typeof pageMarkInputSchema>;

/** POST /lessons/:id/page-marks: the lesson teacher only; one idempotency key saves once. */
export const savePageMarksSchema = z.strictObject({
  idempotency_key: id(),
  student_id: id(),
  marks: z.array(pageMarkInputSchema).min(1).max(PAGE_MARKS_MAX),
});
export type SavePageMarks = z.infer<typeof savePageMarksSchema>;

export const savedPageMarksSchema = z.strictObject({
  saved: z.int().min(0),
  replayed: z.boolean(),
});
export type SavedPageMarks = z.infer<typeof savedPageMarksSchema>;

/** A stored mark as the report form reads it, with the book's title (kept even when disabled). */
export const lessonPageMarkSchema = z.strictObject({
  student_id: id(),
  book_id: id(),
  book_title: z.string(),
  page: bookPageSchema,
  kind: pageMarkKind,
  note: z.string().nullable(),
  // A typed book's word mark (docs/74 Phase 2): the word and letter read from the mark's own
  // version, so a later proofreading fix never moves an old mark. Absent on a PDF book's marks.
  verse: verseNumber.optional(),
  half: verseHalf.optional(),
  word_text: z.string().optional(),
  letter_text: z.string().nullable().optional(),
});
export type LessonPageMark = z.infer<typeof lessonPageMarkSchema>;

export const lessonPageMarksListSchema = z.strictObject({ marks: z.array(lessonPageMarkSchema) });
export type LessonPageMarksList = z.infer<typeof lessonPageMarksListSchema>;
