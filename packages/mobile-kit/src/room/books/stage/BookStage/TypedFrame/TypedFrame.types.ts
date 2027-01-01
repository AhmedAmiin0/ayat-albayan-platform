import type { BookPen, OpenBook } from '@ab/client-core/books';
import type { MushafFontPort } from '@ab/client-core/mushaf';
import type { BookAccess, RoomBooks } from '../../../room';

export interface TypedFrameProps {
  room: RoomBooks;
  pen: BookPen;
  at: { access: BookAccess; book: OpenBook; page: number };
  /** Loads the mushaf font the verses are set in. */
  font: MushafFontPort;
}
