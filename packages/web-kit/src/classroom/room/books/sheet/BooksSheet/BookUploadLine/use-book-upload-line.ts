import { useBookUpload, type BookUploadState } from '@ab/client-core/books';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { BookUploadLineProps } from './BookUploadLine.types';

const U = t.bookRoom.upload;

const lineOf = (state: BookUploadState, maxMb: number): string =>
  ({
    idle: '',
    busy: U.busy,
    processing: U.processing,
    too_large: U.too_large.replace('{mb}', String(maxMb)),
    not_pdf: U.not_pdf,
    failed: U.failed,
  })[state];

/** The PDF upload: the teacher's own book, seen only by them once the render job makes it ready. */
export function useBookUploadLine({ books, access }: BookUploadLineProps) {
  const upload = useBookUpload({ call: access.call, upload: books.upload, maxMb: books.maxMb });
  return {
    busy: upload.state === 'busy',
    line: lineOf(upload.state, books.maxMb),
    pick: upload.pick,
  };
}
