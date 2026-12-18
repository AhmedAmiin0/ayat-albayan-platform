import type { BookPen } from '@ab/client-core/books';
import type { RoomBooks } from '@ab/web-kit/classroom/room/books/room/room-books.types';

export interface BookNoteFieldProps {
  room: RoomBooks;
  pen: BookPen;
  /** The note ring the field writes on. */
  id: string;
}
