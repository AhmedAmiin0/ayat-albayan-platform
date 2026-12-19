import { pageMarksRoutes, type SavedPageMarks } from '@ab/shared';
import type { Call } from '../../core/http';
import { routeQuery } from '../../core/query';
import type {
  LessonBookPagesQuery,
  LessonPageMarksQuery,
  SavePageMarksInput,
} from './page-marks.types';

/** GET /lessons/:id/page-marks: every student's book marks of the lesson, with book titles. */
export const lessonPageMarksQuery = (call: Call, lessonId: string): LessonPageMarksQuery =>
  routeQuery(call, pageMarksRoutes.list, { id: lessonId });

/** POST /lessons/:id/page-marks: one batch; the same idempotency key saves once. */
export const savePageMarks = (call: Call, input: SavePageMarksInput): Promise<SavedPageMarks> =>
  call({ route: pageMarksRoutes.save, params: { id: input.lessonId }, body: input.body });

/** Page links live 10 minutes (docs/74), so the list is read again well before they expire. */
export const BOOK_PAGES_STALE_MS = 5 * 60_000;

/** GET /lessons/:id/book-pages: the lesson's marked pages for the later view (docs/78). */
export const lessonBookPagesQuery = (call: Call, lessonId: string): LessonBookPagesQuery => ({
  ...routeQuery(call, pageMarksRoutes.bookPages, { id: lessonId }),
  staleTime: BOOK_PAGES_STALE_MS,
});
