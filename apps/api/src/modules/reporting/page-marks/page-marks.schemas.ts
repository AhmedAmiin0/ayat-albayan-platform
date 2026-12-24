import { pageMarkKind } from '@ab/shared';
import { z } from 'zod';

/** Why a save is refused, in the order the checks run. */
const PAGE_SAVE_REFUSALS = [
  'not_lesson_teacher',
  'student_not_on_lesson',
  'book_not_open',
  'mark_off_text',
] as const;
export const pageSaveRefusalSchema = z.enum(PAGE_SAVE_REFUSALS);
export type PageSaveRefusal = z.infer<typeof pageSaveRefusalSchema>;

/** save_page_marks answers one row (migration 20261220000110). */
const savedPageRow = z.strictObject({ saved: z.int().min(0), replayed: z.boolean() });
export const savedPageRows = z.tuple([savedPageRow], savedPageRow);

/** A stored mark with its book embedded; the title is read whatever the book's state now. */
export const storedPageMark = z.object({
  student_id: z.uuid(),
  book_id: z.uuid(),
  page: z.int(),
  kind: pageMarkKind,
  note: z.string().nullable(),
  lesson_books: z.object({ title: z.string() }),
  // A typed book's word (docs/74 Phase 2); null on a PDF book's spot marks.
  book_version: z.string().optional(),
  verse: z.int().nullable().optional(),
  half: z
    .union([z.literal(0), z.literal(1)])
    .nullable()
    .optional(),
  word: z.int().nullable().optional(),
  letter: z.int().nullable().optional(),
});
export type StoredPageMark = z.infer<typeof storedPageMark>;
