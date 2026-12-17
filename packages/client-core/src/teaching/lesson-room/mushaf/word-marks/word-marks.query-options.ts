import { wordMarksRoutes, type SavedWordMarks } from '@ab/shared/mushaf';
import type { Call } from '../../../../core/http';
import { routeQuery } from '../../../../core/query';
import type { LessonWordMarksQuery, SaveWordMarksInput } from './word-marks.types';

/** GET /lessons/:id/word-marks: every student's stored marks of the lesson. */
export const lessonWordMarksQuery = (call: Call, lessonId: string): LessonWordMarksQuery =>
  routeQuery(call, wordMarksRoutes.list, { id: lessonId });

/** POST /lessons/:id/word-marks: one batch; the same idempotency key saves once. */
export const saveWordMarks = (call: Call, input: SaveWordMarksInput): Promise<SavedWordMarks> =>
  call({ route: wordMarksRoutes.save, params: { id: input.lessonId }, body: input.body });
