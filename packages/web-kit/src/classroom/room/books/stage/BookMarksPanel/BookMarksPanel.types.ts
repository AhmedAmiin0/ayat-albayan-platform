import type { RoomBooks } from '@ab/web-kit/classroom/room/books/room/room-books.types';

export interface BookMarksPanelProps {
  room: RoomBooks;
}

/** One row of the lesson's book marks. */
export interface BookMarkRow {
  id: string;
  /** The swatch classes: a ring kind's stroke look or a band's fill. */
  swatch: string;
  label: string;
  note: string | null;
}
