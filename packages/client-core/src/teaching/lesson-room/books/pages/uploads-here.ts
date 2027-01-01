import type { RoomTarget } from '@ab/schedule';
import type { RoomBookList } from './books-pages.types';

interface UploadCheck {
  target: RoomTarget;
  /** The login holds books.upload_own. */
  canUpload: boolean;
  /** The room's list, once read. */
  list: RoomBookList | undefined;
}

/** The list names an upload of this person's own that is still being prepared. */
export const preparing = (list: RoomBookList | undefined): boolean =>
  (list?.own_pending ?? []).some((book) => book.status === 'processing');

/** An admin's upload in this meeting joins the academy's library (docs/81 §7). */
export const uploadsToLibrary = (list: RoomBookList | undefined): boolean =>
  list?.uploads_to_library === true;

/** The sheet says so until the file has its own row: one line at a time about where it goes. */
export const saysToLibrary = (list: RoomBookList | undefined): boolean =>
  uploadsToLibrary(list) && !preparing(list);

/** A meeting decides in its list whether an upload would show there; a lesson always shows it. */
export const uploadsHere = ({ target, canUpload, list }: UploadCheck): boolean =>
  canUpload && (target.kind === 'lesson' || list?.can_upload === true);
