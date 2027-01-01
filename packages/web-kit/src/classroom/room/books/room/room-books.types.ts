import type { Call } from '@ab/client-core';
import type { BookSlotUpload, BookStore, SaveBookMarks } from '@ab/client-core/books';
import type { MushafStorage } from '@ab/client-core/mushaf';
import type { RoomJoinResult, RoomTarget } from '@ab/schedule';
import type { RoomController } from '@ab/web-kit/classroom/room/livekit/use-room';
import type { MarksStudent } from '@ab/web-kit/classroom/room/mushaf/room/room-mushaf.types';

/** What the page that opened the room says about the lesson's books (docs/74). */
export interface BookRoomOptions {
  /** settings.classroom_books_enabled: off hides every book control and closes a shared book. */
  enabled: boolean;
  /**
   * `enabled` is the server's value (the settings answered), not the default while they load,
   * so a reload never closes a restored book on the default. Absent: known.
   */
  known?: boolean | undefined;
  /** books.upload_own: the PDF upload at the end of the sheet. */
  canUpload?: boolean | undefined;
  /** settings.books_max_mb. */
  maxMb?: number | undefined;
  /** The save to the report; absent: no save button (a meeting, an admin's visit). */
  onSaveMarks?: SaveBookMarks | undefined;
  students?: readonly MarksStudent[] | undefined;
  /** Test seams: the API and the storage upload (the app's own by default). */
  call?: Call | undefined;
  upload?: BookSlotUpload | undefined;
  /** Where a leader keeps the book across a reload (this browser's localStorage by default). */
  storage?: MushafStorage | undefined;
}

/** How the room reads a book's pages: its lesson or meeting and this viewer's token. */
export interface BookAccess {
  call: Call;
  target: RoomTarget;
  token: string;
}

/** The books sheet: shown or not. */
export interface BooksSheetState {
  shown: boolean;
  show: () => void;
  hide: () => void;
}

/** The room's shared book for this viewer. */
export interface RoomBooks {
  store: BookStore;
  /** A book is shared and this viewer is known in the room: the stage shows its page. */
  open: boolean;
  /** A leader, the switch on, a room of our own classroom (not a Meet lesson). */
  canShare: boolean;
  /** Null when the room cannot read pages (neither a lesson nor a meeting). */
  access: BookAccess | null;
  canUpload: boolean;
  maxMb: number;
  upload: BookSlotUpload;
  onSaveMarks: SaveBookMarks | null;
  students: readonly MarksStudent[];
  sheet: BooksSheetState;
  /** The line that a book shown again was refused. */
  refused: BooksSheetState;
}

export interface RoomBooksInput {
  room: RoomController;
  join: Pick<RoomJoinResult, 'role' | 'meet' | 'token' | 'room'>;
  options: BookRoomOptions;
}
