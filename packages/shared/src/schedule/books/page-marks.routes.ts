import { defineRoute } from '@ab/core';
import { z } from 'zod';
import {
  lessonPageMarksListSchema,
  savePageMarksSchema,
  savedPageMarksSchema,
} from './page-marks.schemas';

const byLesson = z.object({ id: z.uuid() });
const tags = ['reports'] as const;

/** docs/74 «Report»: the room's book marks reach the lesson report through these two calls. */
export const pageMarksRoutes = {
  /**
   * The lesson's teacher only (403); 400 student_not_on_lesson; a replayed key answers the first
   * save with replayed: true; the same key for another lesson or student is 409.
   */
  save: defineRoute({
    method: 'POST',
    path: '/lessons/:id/page-marks',
    params: byLesson,
    body: savePageMarksSchema,
    response: savedPageMarksSchema,
    permissions: ['reports.write'],
    tags,
  }),
  list: defineRoute({
    method: 'GET',
    path: '/lessons/:id/page-marks',
    params: byLesson,
    response: lessonPageMarksListSchema,
    permissions: ['reports.read'],
    tags,
  }),
};
