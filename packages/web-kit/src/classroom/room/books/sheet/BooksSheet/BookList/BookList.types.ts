import type { LessonRoomBook } from '@ab/shared';

export interface BookListProps {
  books: readonly LessonRoomBook[];
  /** The book on the stage now. */
  shownId: string | null;
  onPick: (book: LessonRoomBook) => void;
}
