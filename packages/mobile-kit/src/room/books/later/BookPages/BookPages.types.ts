import type { LessonBookPage } from '@ab/shared';

export interface BookPagesProps {
  /** The lesson's marked pages, in the order the server lists them. */
  pages: readonly LessonBookPage[];
}
