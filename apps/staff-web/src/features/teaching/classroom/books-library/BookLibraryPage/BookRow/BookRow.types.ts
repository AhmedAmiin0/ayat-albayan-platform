import type { LessonBook } from '@ab/shared';

export interface BookRowProps {
  book: LessonBook;
  onAssign: (book: LessonBook) => void;
  onRename: (book: LessonBook) => void;
  /** A typed book: read its text, switched on or not (docs/74 Phase 2). */
  onRead: (book: LessonBook) => void;
}
