import type { RoomBooks } from '@ab/web-kit/classroom/room/books/room/room-books.types';
import type { RoomMushaf } from '@ab/web-kit/classroom/room/mushaf/room/room-mushaf.types';

export interface StageShareButtonProps {
  mushaf: RoomMushaf;
  books?: RoomBooks | undefined;
}
