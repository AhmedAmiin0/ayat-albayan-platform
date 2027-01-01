import type { BookFailure, OwnPendingBook } from '@ab/shared';
import type { BookUploadState } from './book-upload.types';
import type { FailureWords, LineWords, UploadWords } from './upload-words.types';

/** What the upload line says in this state, in the viewer's language (web and phone alike). */
export const uploadLineText = (
  state: BookUploadState,
  { words, maxMb, progress }: LineWords,
): string =>
  ({
    idle: '',
    hashing: words.hashing.replace('{pct}', String(Math.round(progress * 100))),
    busy: words.busy,
    processing: words.processing,
    library: words.library,
    too_large: words.too_large.replace('{mb}', String(maxMb)),
    not_pdf: words.not_pdf,
    not_teacher: words.not_teacher,
    failed: words.failed,
  })[state];

const known = (failure: BookFailure | null): failure is Exclude<BookFailure, 'other'> =>
  failure !== null && failure !== 'other';

const reasonOf = (
  failure: BookFailure | null,
  words: { upload: UploadWords; failure: FailureWords },
) => (known(failure) ? words.failure[failure] : words.upload.otherFailure);

/** What an own upload's row says: being prepared, or why it failed and to pick another file. */
export function ownUploadText(
  book: OwnPendingBook,
  words: { upload: UploadWords; failure: FailureWords },
): string {
  const why = () => words.upload.bookFailed.replace('{reason}', reasonOf(book.failure, words));
  return book.status === 'processing' ? words.upload.preparing : why();
}
