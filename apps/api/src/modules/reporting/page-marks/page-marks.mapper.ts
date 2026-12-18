import {
  lessonPageMarksListSchema,
  type LessonPageMarksList,
  type SavedPageMarks,
} from '@ab/shared';
import { z } from 'zod';
import { savedPageRows, storedPageMark } from './page-marks.schemas';

const flatten = ({ lesson_books, ...mark }: z.infer<typeof storedPageMark>) => ({
  ...mark,
  book_title: lesson_books.title,
});

/** Stored rows → the list the report form reads; an unknown kind or a lost book throws. */
export const toPageMarksList = (rows: unknown): LessonPageMarksList =>
  lessonPageMarksListSchema.parse({ marks: z.array(storedPageMark).parse(rows).map(flatten) });

/** save_page_marks' one row → the save's answer. */
export const toSavedPageMarks = (data: unknown): SavedPageMarks => {
  const [{ saved, replayed }] = savedPageRows.parse(data);
  return { saved, replayed };
};
