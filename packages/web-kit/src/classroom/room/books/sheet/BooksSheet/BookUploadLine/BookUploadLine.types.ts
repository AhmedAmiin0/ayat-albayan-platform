import type { LessonRoomBookList } from '@ab/shared';
import type { BookAccess, RoomBooks } from '@ab/web-kit/classroom/room/books/room/room-books.types';

export interface BookUploadLineProps {
  books: RoomBooks;
  access: BookAccess;
  /** The sheet's list: once it names the own uploads, their rows say how each is doing. */
  list?: LessonRoomBookList | undefined;
  /** The file joins the academy's library, not this person's own books. */
  toLibrary: boolean;
}
