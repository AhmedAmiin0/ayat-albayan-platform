import type { RoomBooks } from '../../room';

export interface BookPagerProps {
  room: RoomBooks;
  /** The open book's page count, once its first page is read. */
  count: number | null;
}
