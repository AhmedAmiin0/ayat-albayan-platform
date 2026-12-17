import {
  lessonWordMarksList,
  type LessonWordMarksList,
  type SavedWordMarks,
} from '@ab/shared/mushaf';
import { savedRows } from './word-marks.schemas';

/** Stored rows → the list the report form reads; a kind the contract does not know throws. */
export const toWordMarksList = (rows: unknown): LessonWordMarksList =>
  lessonWordMarksList.parse({ marks: rows });

/** save_word_marks' one row → the save's answer. */
export const toSaved = (data: unknown): SavedWordMarks => {
  const [{ saved, replayed }] = savedRows.parse(data);
  return { saved, replayed };
};
