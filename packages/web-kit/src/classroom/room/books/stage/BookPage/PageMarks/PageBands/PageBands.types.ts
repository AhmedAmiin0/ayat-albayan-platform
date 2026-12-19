import type { PageBox } from '@ab/client-core/books';
import type { RoomBooks } from '@ab/web-kit/classroom/room/books/room/room-books.types';

export interface PageBandsProps {
  room: RoomBooks;
  box: PageBox;
}
