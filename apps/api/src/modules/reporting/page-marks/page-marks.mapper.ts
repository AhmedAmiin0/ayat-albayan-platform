import {
  letterParts,
  locatorWord,
  lessonPageMarksListSchema,
  type LessonPageMarksList,
  type SavedPageMarks,
} from '@ab/shared';
import { z } from 'zod';
import type { TypedTexts } from '@/modules/teaching/student-recordings/lesson-books/store';
import { savedPageRows, storedPageMark, type StoredPageMark } from './page-marks.schemas';

/** A word mark's verse, half, word and letter, read from the text of its own version. */
function wordOf(row: StoredPageMark, texts: TypedTexts) {
  const { verse, half, word, letter } = row;
  if (verse == null || half == null || word == null) return {};
  const book = texts.get(`${row.book_id}:${row.book_version ?? ''}`);
  const text = (book && locatorWord(book, { n: verse, h: half, w: word })) ?? '';
  const marked = letter == null ? null : letterParts(text, letter);
  return { verse, half, word_text: text, letter_text: marked?.letter ?? null };
}

const flatten = (row: StoredPageMark, texts: TypedTexts) => ({
  student_id: row.student_id,
  book_id: row.book_id,
  book_title: row.lesson_books.title,
  page: row.page,
  kind: row.kind,
  note: row.note,
  ...wordOf(row, texts),
});

/** Stored rows → the list the report form reads; an unknown kind or a lost book throws. */
export const toPageMarksList = (rows: unknown, texts: TypedTexts = new Map()): LessonPageMarksList =>
  lessonPageMarksListSchema.parse({
    marks: z
      .array(storedPageMark)
      .parse(rows)
      .map((row) => flatten(row, texts)),
  });

/** save_page_marks' one row → the save's answer. */
export const toSavedPageMarks = (data: unknown): SavedPageMarks => {
  const [{ saved, replayed }] = savedPageRows.parse(data);
  return { saved, replayed };
};
