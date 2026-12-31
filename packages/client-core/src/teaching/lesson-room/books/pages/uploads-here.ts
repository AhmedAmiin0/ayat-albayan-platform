import type { JoinRole, RoomTarget } from '@ab/schedule';
import type { RoomBookList } from './books-pages.types';

interface UploadCheck {
  target: RoomTarget;
  /** The login holds books.upload_own. */
  canUpload: boolean;
  /** The room's list, once read. */
  list: RoomBookList | undefined;
}

/**
 * An admin without a teacher record uploads to the academy's library (docs/81 §7): the list then
 * names no uploads of their own.
 */
export const uploadsToLibrary = (role: JoinRole | null, list: RoomBookList | undefined): boolean =>
  role === 'admin' && list !== undefined && list.own_pending === undefined;

/** A meeting decides in its list whether an upload would show there; a lesson always shows it. */
export const uploadsHere = ({ target, canUpload, list }: UploadCheck): boolean =>
  canUpload && (target.kind === 'lesson' || list?.can_upload === true);
