import { pageMarksRoutes, type SavedPageMarks } from '@ab/shared';
import type { Call } from '../../core/http';
import { routeQuery } from '../../core/query';
import type { LessonPageMarksQuery, SavePageMarksInput } from './page-marks.types';

/** GET /lessons/:id/page-marks: every student's book marks of the lesson, with book titles. */
export const lessonPageMarksQuery = (call: Call, lessonId: string): LessonPageMarksQuery =>
  routeQuery(call, pageMarksRoutes.list, { id: lessonId });

/** POST /lessons/:id/page-marks: one batch; the same idempotency key saves once. */
export const savePageMarks = (call: Call, input: SavePageMarksInput): Promise<SavedPageMarks> =>
  call({ route: pageMarksRoutes.save, params: { id: input.lessonId }, body: input.body });
