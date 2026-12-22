import { uploadLineState, useBookUpload, type BookUploadState } from '@ab/client-core/books';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { BookUploadLineProps } from './BookUploadLine.types';

const U = t.bookRoom.upload;

interface LineInput {
  maxMb: number;
  progress: number;
}

const lineOf = (state: BookUploadState, input: LineInput): string =>
  ({
    idle: '',
    hashing: U.hashing.replace('{pct}', String(Math.round(input.progress * 100))),
    busy: U.busy,
    processing: U.processing,
    too_large: U.too_large.replace('{mb}', String(input.maxMb)),
    not_pdf: U.not_pdf,
    failed: U.failed,
  })[state];

const sending = (state: BookUploadState): boolean => state === 'hashing' || state === 'busy';

/** The PDF upload: the teacher's own book, seen only by them once the render job makes it ready. */
export function useBookUploadLine({ books, access, list }: BookUploadLineProps) {
  const upload = useBookUpload({ call: access.call, upload: books.upload, maxMb: books.maxMb });
  const state = uploadLineState(upload.state, list);
  return {
    busy: sending(upload.state),
    line: lineOf(state, { maxMb: books.maxMb, progress: upload.progress }),
    pick: upload.pick,
  };
}
