import type { MarkKind } from '@ab/shared';
import type { RoomBooks } from '@ab/web-kit/classroom/room/books/room/room-books.types';

export interface BookMarksPanelProps {
  room: RoomBooks;
}

/** One row of the lesson's book marks. */
export interface BookMarkRow {
  id: string;
  kind: MarkKind;
  label: string;
  note: string | null;
}
