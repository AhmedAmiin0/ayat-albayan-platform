import type { LessonBook } from '@ab/shared';

export interface BookRowProps {
  book: LessonBook;
  onAssign: (book: LessonBook) => void;
  onRename: (book: LessonBook) => void;
}
