import type { OwnPendingBook } from '@ab/shared';
import { uploadsToLibrary, type RoomBookList } from '../pages';
import type { BookUploadState } from './book-upload.types';

type ListSpeaks = (list: RoomBookList | undefined) => boolean;

/** The lists whose rows say how a sent file is doing; a lesson's never names a library file. */
const ROWS_SPEAK: Readonly<Partial<Record<BookUploadState, ListSpeaks>>> = {
  processing: (list) => list?.own_pending !== undefined,
  library: uploadsToLibrary,
};

/**
 * What the upload line says: once the list names a person's own uploads, their rows say
 * «being prepared», «ready» (in the list) or why it failed, so the line goes quiet.
 */
export const uploadLineState = (
  state: BookUploadState,
  list: RoomBookList | undefined,
): BookUploadState => (ROWS_SPEAK[state]?.(list) === true ? 'idle' : state);

/** The person's own uploads not ready yet, as the list names them (none from an older API). */
export const ownPendingOf = (list: RoomBookList | undefined): OwnPendingBook[] =>
  list?.own_pending ?? [];
