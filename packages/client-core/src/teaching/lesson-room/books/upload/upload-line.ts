import type { LessonRoomBookList, OwnPendingBook } from '@ab/shared';
import type { BookUploadState } from './book-upload.types';

const rowsSpeak = (state: BookUploadState, list: LessonRoomBookList | undefined): boolean =>
  state === 'processing' && list?.own_pending !== undefined;

/**
 * What the upload line says: once the list names the teacher's own uploads, their rows say
 * «being prepared», «ready» (in the list) or why it failed, so the line goes quiet.
 */
export const uploadLineState = (
  state: BookUploadState,
  list: LessonRoomBookList | undefined,
): BookUploadState => (rowsSpeak(state, list) ? 'idle' : state);

/** The teacher's own uploads not ready yet, as the list names them (none from an older API). */
export const ownPendingOf = (list: LessonRoomBookList | undefined): OwnPendingBook[] =>
  list?.own_pending ?? [];
