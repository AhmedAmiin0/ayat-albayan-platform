import type { BookPen, OpenBook } from '@ab/client-core/books';
import type { BookAccess, RoomBooks } from '@ab/web-kit/classroom/room/books/room/room-books.types';

export interface TypedPageAreaProps {
  room: RoomBooks;
  at: { access: BookAccess; book: OpenBook };
  pen: BookPen;
}
