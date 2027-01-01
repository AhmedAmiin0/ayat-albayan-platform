import {
  uploadLineState,
  uploadLineText,
  useBookUpload,
  type BookUploadState,
} from '@ab/client-core/books';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { BookUploadLineProps } from './BookUploadLine.types';

const sending = (state: BookUploadState): boolean => state === 'hashing' || state === 'busy';

/** The PDF upload: a teacher's own book, seen only by them, or an admin's for the library. */
export function useBookUploadLine({ books, access, list }: BookUploadLineProps) {
  const upload = useBookUpload({ call: access.call, upload: books.upload, maxMb: books.maxMb });
  const state = uploadLineState(upload.state, list);
  const line = { words: t.bookRoom.upload, maxMb: books.maxMb, progress: upload.progress };
  return {
    busy: sending(upload.state),
    line: uploadLineText(state, line),
    pick: upload.pick,
  };
}
