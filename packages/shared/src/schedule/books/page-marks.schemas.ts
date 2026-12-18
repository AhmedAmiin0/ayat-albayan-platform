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

/** One lesson's book marks in one save. */
export const PAGE_MARKS_MAX = 500;
export const PAGE_MARK_NOTE_MAX = 200;

/** A saved mark is a ring of docs/73's kinds or a highlighter band (docs/78 Part 1). */
export const pageMarkKind = z.enum([...markKind.options, 'highlight']);
export type PageMarkKind = z.infer<typeof pageMarkKind>;

const placed = {
  id: z.uuid(),
  book_id: z.uuid(),
  book_version: bookVersionSchema,
  page: bookPageSchema,
  x: pageUnit,
  y: pageUnit,
};

/** `id` is the room's mark id, so a repeated batch saves it once; x, y a ring's centre. */
const ringInput = z.strictObject({
  ...placed,
  kind: markKind,
  note: z.string().trim().min(1).max(PAGE_MARK_NOTE_MAX).optional(),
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

export const pageMarkInputSchema = z.discriminatedUnion('kind', [ringInput, bandInput]);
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
});
export type LessonPageMark = z.infer<typeof lessonPageMarkSchema>;

export const lessonPageMarksListSchema = z.strictObject({ marks: z.array(lessonPageMarkSchema) });
export type LessonPageMarksList = z.infer<typeof lessonPageMarksListSchema>;
