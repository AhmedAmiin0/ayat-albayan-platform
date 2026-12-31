import type { RoomMushaf } from '../../../../mushaf';
import type { BookAccess, RoomBooks } from '../../../room';

export interface StageToggleProps {
  books: RoomBooks;
  access: BookAccess;
  mushaf: RoomMushaf;
}
