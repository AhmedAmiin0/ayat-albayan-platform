import type { BookPen, TypedPageRead } from '@ab/client-core/books';
import type { RoomBooks } from '../../room';

export interface TypedPageProps {
  room: RoomBooks;
  pen: BookPen;
  read: TypedPageRead;
  /** The mushaf font's family once loaded; the UI face until then. */
  face: string | undefined;
}
