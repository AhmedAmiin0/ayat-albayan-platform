import type { LessonRoomBookList, OwnPendingBook } from '@ab/shared';
import type { BookUploadPorts } from '../../../room';

export interface BookUploadsProps {
  /** Null unless this teacher may upload here (books.upload_own, and a room that would show it). */
  uploads: BookUploadPorts | null;
  own: readonly OwnPendingBook[];
  list: LessonRoomBookList | undefined;
  /** The file joins the academy's library, not this person's own books. */
  toLibrary: boolean;
}
