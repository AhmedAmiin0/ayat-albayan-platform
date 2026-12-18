import type { BookPen, OpenBook } from '@ab/client-core/books';
import type { BookAccess, RoomBooks } from '../../../room';

export interface BookFrameProps {
  room: RoomBooks;
  pen: BookPen;
  at: { access: BookAccess; book: OpenBook; page: number };
}
