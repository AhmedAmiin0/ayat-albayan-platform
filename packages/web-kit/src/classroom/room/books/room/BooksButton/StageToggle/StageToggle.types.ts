import type { BookAccess, RoomBooks } from '@ab/web-kit/classroom/room/books/room/room-books.types';
import type { RoomMushaf } from '@ab/web-kit/classroom/room/mushaf/room/room-mushaf.types';

export interface StageToggleProps {
  books: Pick<RoomBooks, 'store' | 'refused'>;
  access: BookAccess;
  mushaf: Pick<RoomMushaf, 'mushaf' | 'canShare'>;
}
