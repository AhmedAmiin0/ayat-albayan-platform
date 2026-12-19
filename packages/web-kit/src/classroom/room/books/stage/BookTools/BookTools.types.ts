import type { BookPen } from '@ab/client-core/books';
import type { RoomBooks } from '@ab/web-kit/classroom/room/books/room/room-books.types';

export interface BookToolsProps {
  room: RoomBooks;
  pen: BookPen;
}
