import { id } from '@ab/core';
import { z } from 'zod';
import { markKind } from '../../reports';
import { bookPageSchema, bookVersionSchema } from './books.schemas';
import { pageUnit } from './book-messages.schemas';

/** One lesson's book marks in one save. */
export const PAGE_MARKS_MAX = 500;
export const PAGE_MARK_NOTE_MAX = 200;

/** A ring the teacher placed; `id` is the room's mark id, so a repeated batch saves it once. */
export const pageMarkInputSchema = z.strictObject({
  id: z.uuid(),
  book_id: z.uuid(),
  book_version: bookVersionSchema,
  page: bookPageSchema,
  x: pageUnit,
  y: pageUnit,
  kind: markKind,
  note: z.string().trim().min(1).max(PAGE_MARK_NOTE_MAX).optional(),
});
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
  kind: markKind,
  note: z.string().nullable(),
});
export type LessonPageMark = z.infer<typeof lessonPageMarkSchema>;

export const lessonPageMarksListSchema = z.strictObject({ marks: z.array(lessonPageMarkSchema) });
export type LessonPageMarksList = z.infer<typeof lessonPageMarksListSchema>;
