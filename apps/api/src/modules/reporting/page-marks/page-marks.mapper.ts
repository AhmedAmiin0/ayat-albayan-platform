import {
  letterParts,
  locatorWord,
  lessonPageMarksListSchema,
  type LessonPageMarksList,
  type SavedPageMarks,
  type TypedBook,
  type TypedTexts,
  type WordLocator,
} from '@ab/shared';
import { z } from 'zod';
import { savedPageRows, storedPageMark, type StoredPageMark } from './page-marks.schemas';

/** A stored word mark's locator; a PDF spot mark has none and fails this parse. */
const storedWord = z.object({
  book_version: z.string(),
  verse: z.int(),
  half: z.union([z.literal(0), z.literal(1)]),
  word: z.int(),
  letter: z.int().nullable(),
});

/** The word in its version's text; empty when that version is not stored. */
const wordText = (book: TypedBook | undefined, at: WordLocator): string =>
  (book && locatorWord(book, at)) ?? '';

/** A word mark's verse, half, word and letter, read from the text of its own version. */
function wordOf(row: StoredPageMark, texts: TypedTexts) {
  const parsed = storedWord.safeParse(row);
  if (!parsed.success) return {};
  const { book_version: version, verse, half, word, letter } = parsed.data;
  const text = wordText(texts.get(`${row.book_id}:${version}`), { n: verse, h: half, w: word });
  const marked = letter === null ? null : letterParts(text, letter);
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
export const toPageMarksList = (
  rows: unknown,
  texts: TypedTexts = new Map(),
): LessonPageMarksList =>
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
