import type { BookPen } from '@ab/client-core/books';
import type { RoomBooks } from '../../room';

export interface BookNotesProps {
  room: RoomBooks;
  pen: BookPen;
}
