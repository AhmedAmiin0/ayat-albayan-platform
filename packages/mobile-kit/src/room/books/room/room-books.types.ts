import type { Call, Sha256 } from '@ab/client-core';
import type { BookSlotUpload, BookStore, PickedFile, SaveBookMarks } from '@ab/client-core/books';
import type { MarksStudent } from '@ab/client-core/mushaf';
import type { JoinRole, RoomTarget } from '@ab/schedule';
import type { RoomData } from '../../model/room-data.types';
import type { RoomSnapshot } from '../../model/room-types';

/** What the app that opened the room says about the lesson's books (docs/74 PR B). */
export interface BookRoomOptions {
  /** settings.classroom_books_enabled: off hides the books button and closes a shared book. */
  enabled: boolean;
  /** `enabled` is the server's recent answer, not a default or an old saved one. Absent: known. */
  known?: boolean | undefined;
  /** The save to the report; absent: no save button (the family app, an admin's visit). */
  onSaveMarks?: SaveBookMarks | undefined;
  /** The lesson's students: a group lesson asks which one's report gets the marks. */
  students?: readonly MarksStudent[] | undefined;
  /** Test seam: the API (the app's own by default). */
  call?: Call | undefined;
  /** books.upload_own: the PDF upload at the end of the sheet. */
  canUpload?: boolean | undefined;
  /** settings.books_max_mb. */
  maxMb?: number | undefined;
  /** Test seams: the picker, the storage upload and the digest (the phone's own by default). */
  pick?: BookPicker | undefined;
  upload?: BookSlotUpload | undefined;
  sha256?: Sha256 | undefined;
}

/** The system file picker: a PDF, or null when the teacher backs out. */
export type BookPicker = () => Promise<PickedFile | null>;

/** What the sheet's upload row needs. */
export interface BookUploadPorts {
  call: Call;
  maxMb: number;
  pick: BookPicker;
  upload: BookSlotUpload;
  sha256: Sha256;
}

/** How the room reads a book's pages: its lesson or meeting and this viewer's token. */
export interface BookAccess {
  call: Call;
  target: RoomTarget;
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
  /** A leader, the switch on, a room of our own classroom (not a Meet lesson). */
  canShare: boolean;
  /** Null when the room cannot read pages (not joined yet). */
  access: BookAccess | null;
  onSaveMarks: SaveBookMarks | null;
  students: readonly MarksStudent[];
  sheet: BooksSheetState;
  /** The line that a book shown again was refused. */
  refused: BooksSheetState;
  /** A leader who may share books and holds books.upload_own; else null. */
  uploads: BookUploadPorts | null;
}

export interface BookJoin {
  role: JoinRole | null;
  meet: boolean;
  target: RoomTarget;
  /** The LiveKit room token: the credential of a page read. */
  token: string | null;
}

export interface RoomBooksInput {
  room: RoomData;
  snap: Pick<RoomSnapshot, 'status' | 'tiles'>;
  join: BookJoin;
  options: BookRoomOptions;
}
