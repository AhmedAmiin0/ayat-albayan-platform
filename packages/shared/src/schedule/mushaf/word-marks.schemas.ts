import { id } from '@ab/core';
import { z } from 'zod';
import { markKind, wordKey } from './mushaf.schemas';

/** One lesson's marks in one save; a lesson page holds far fewer. */
export const WORD_MARKS_MAX = 500;

export const wordMarkInput = z.strictObject({ word: wordKey, kind: markKind });
export type WordMarkInput = z.infer<typeof wordMarkInput>;

/**
 * POST /lessons/:id/word-marks: the lesson teacher saves the room's marks in one batch; the same
 * idempotency key saves once however often it is sent.
 */
export const saveWordMarksBody = z.strictObject({
  idempotency_key: id(),
  student_id: id(),
  marks: z.array(wordMarkInput).min(1).max(WORD_MARKS_MAX),
});
export type SaveWordMarksBody = z.infer<typeof saveWordMarksBody>;

export const savedWordMarks = z.object({ saved: z.int().min(0), replayed: z.boolean() });
export type SavedWordMarks = z.infer<typeof savedWordMarks>;

/** A stored mark as the PDF and the report form read it: the form sends it back, so no fallback. */
export const lessonWordMark = z.object({
  word: wordKey,
  kind: markKind,
  student_id: id(),
});
export type LessonWordMark = z.infer<typeof lessonWordMark>;

export const lessonWordMarksList = z.object({ marks: z.array(lessonWordMark) });
export type LessonWordMarksList = z.infer<typeof lessonWordMarksList>;
