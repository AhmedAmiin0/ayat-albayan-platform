import type { BookPageView, BookPen } from '@ab/client-core/books';
import type { UseQueryResult } from '@tanstack/react-query';
import type { RoomBooks } from '../../room';

export interface BookCanvasProps {
  room: RoomBooks;
  pen: BookPen;
  /** The read of the page on screen (its signed image and the book's page count). */
  read: UseQueryResult<BookPageView>;
  page: number;
}
