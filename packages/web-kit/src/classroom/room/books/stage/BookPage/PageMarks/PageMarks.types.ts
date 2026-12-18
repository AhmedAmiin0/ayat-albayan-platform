import type { PageBox, PagePoint } from '@ab/client-core/books';
import type { RoomBooks } from '@ab/web-kit/classroom/room/books/room/room-books.types';

export interface PageMarksProps {
  room: RoomBooks;
  /** The page image's own size in pixels, the SVG layer's viewBox. */
  box: PageBox;
  /** The keyboard cursor, shown while the page has keyboard focus; null when no one may mark. */
  cursor: PagePoint | null;
}
