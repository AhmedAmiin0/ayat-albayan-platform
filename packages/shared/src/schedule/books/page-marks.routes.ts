import { defineRoute } from '@ab/core';
import { z } from 'zod';
import { lessonBookPagesSchema } from './lesson-book-pages.schemas';
import {
  lessonPageMarksListSchema,
  savePageMarksSchema,
  savedPageMarksSchema,
} from './page-marks.schemas';

const byLesson = z.object({ id: z.uuid() });
const tags = ['reports'] as const;

/** docs/74 «Report»: the room's book marks reach the lesson report; docs/78 shows them later. */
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
  /**
   * The lesson's teacher, an admin, and a family login of the lesson's student; 404
   * lesson_not_found for anyone else's family, 403 for other staff. Only marked pages.
   */
  bookPages: defineRoute({
    method: 'GET',
    path: '/lessons/:id/book-pages',
    params: byLesson,
    response: lessonBookPagesSchema,
    permissions: ['reports.read', 'self.portal'],
    tags,
  }),
};
