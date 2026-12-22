import { bookFailureSchema, type BookFailure, type OwnPendingBook } from '@ab/shared';
import { z } from 'zod';
import { t } from '../../../../../../lib/i18n/i18n';

const U = t.bookRoom.upload;
const F = t.bookApi.failure;

/** Each render job reason in the viewer's words; «other» for a reason the app does not know. */
const REASONS = z.record(bookFailureSchema, z.string()).readonly().decode({
  locked: F.locked,
  tooManyPages: F.tooManyPages,
  mismatch: F.mismatch,
  missing: F.missing,
  unreadable: F.unreadable,
  notPdf: F.notPdf,
  tooLarge: F.tooLarge,
  other: U.otherFailure,
});

const reasonOf = (failure: BookFailure | null): string => REASONS[failure ?? 'other'];

/** What a row says of an own upload: being prepared, or why it failed and what to do. */
export const ownUploadLine = (book: OwnPendingBook): string =>
  book.status === 'processing'
    ? U.preparing
    : U.bookFailed.replace('{reason}', reasonOf(book.failure));
