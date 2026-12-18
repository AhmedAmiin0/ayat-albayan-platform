import type { LessonBookPage } from '@ab/shared';

export interface MarkedPageProps {
  /** One marked page of a lesson (GET /lessons/:id/book-pages), its image signed for a while. */
  page: LessonBookPage;
}
