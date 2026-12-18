import type { Call } from '@ab/client-core';
import type { BookStore, SaveBookMarks } from '@ab/client-core/books';
import type { MarksStudent } from '@ab/client-core/mushaf';
import type { JoinRole } from '@ab/schedule';
import type { RoomData } from '../../model/room-data.types';
import type { RoomSnapshot } from '../../model/room-types';

/** What the app that opened the room says about the lesson's books (docs/74 PR B). */
export interface BookRoomOptions {
  /** settings.classroom_books_enabled: off hides the books button. */
  enabled: boolean;
  /** The save to the report; absent: no save button (the family app, an admin's visit). */
  onSaveMarks?: SaveBookMarks | undefined;
  /** The lesson's students: a group lesson asks which one's report gets the marks. */
  students?: readonly MarksStudent[] | undefined;
  /** Test seam: the API (the app's own by default). */
  call?: Call | undefined;
}

/** How the room reads a book's pages: the lesson and this viewer's room token. */
export interface BookAccess {
  call: Call;
  lessonId: string;
  token: string;
}

export interface BooksSheetState {
  shown: boolean;
  show: () => void;
  hide: () => void;
}

/** The room's shared book for this viewer. */
export interface RoomBooks {
  store: BookStore;
  /** A book is shared and this viewer is known in the room: its page takes the videos' place. */
  open: boolean;
  /** A leader, the switch on, a lesson in our own classroom (not a Meet lesson). */
  canShare: boolean;
  /** Null when the room cannot read pages (a meeting, not joined yet). */
  access: BookAccess | null;
  onSaveMarks: SaveBookMarks | null;
  students: readonly MarksStudent[];
  sheet: BooksSheetState;
}

export interface BookJoin {
  role: JoinRole | null;
  meet: boolean;
  /** The lesson of this room; null in a meeting. */
  lessonId: string | null;
  /** The LiveKit room token: the credential of a page read. */
  token: string | null;
}

export interface RoomBooksInput {
  room: RoomData;
  snap: Pick<RoomSnapshot, 'status' | 'tiles'>;
  join: BookJoin;
  options: BookRoomOptions;
}
