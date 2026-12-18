import type { BookPen } from '@ab/client-core/books';
import type { RoomBooks } from '../../room';

export interface BookToolsProps {
  room: RoomBooks;
  pen: BookPen;
}
