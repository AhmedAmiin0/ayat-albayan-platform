import { defineRoute } from '@ab/core';
import { z } from 'zod';
import { lessonWordMarksList, saveWordMarksBody, savedWordMarks } from './word-marks.schemas';

const byLesson = z.object({ id: z.uuid() });
const tags = ['reports'] as const;

/** docs/73: the room's marks go to the lesson report through these two calls. */
export const wordMarksRoutes = {
  /**
   * The lesson's teacher only (403 otherwise); 400 student_not_on_lesson. A replayed idempotency
   * key answers the first save's count with replayed: true and writes nothing; the same key sent
   * for another lesson or student is 409 word_mark_key_reused.
   */
  save: defineRoute({
    method: 'POST',
    path: '/lessons/:id/word-marks',
    params: byLesson,
    body: saveWordMarksBody,
    response: savedWordMarks,
    permissions: ['reports.write'],
    tags,
  }),
  /** The stored marks of every student of the lesson, for the report form. */
  list: defineRoute({
    method: 'GET',
    path: '/lessons/:id/word-marks',
    params: byLesson,
    response: lessonWordMarksList,
    permissions: ['reports.read'],
    tags,
  }),
};
