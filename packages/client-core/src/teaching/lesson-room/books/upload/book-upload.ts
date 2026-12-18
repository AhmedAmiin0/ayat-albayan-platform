import { BOOK_TITLE_MAX, bookLibraryRoutes, ownBookRoutes, type LessonBook } from '@ab/shared';
import { apiErrorCode } from '../../../../core/http';
import type { BookUploadDeps, BookUploadState, PickedFile } from './book-upload.types';

const MiB = 1024 * 1024;
const PDF = 'application/pdf';

const hex = (bytes: ArrayBuffer): string =>
  [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, '0')).join('');

/** The book's version: the file's sha256 as lower-case hex (the render job checks it again). */
export const sha256Hex = async (bytes: ArrayBuffer): Promise<string> =>
  hex(await crypto.subtle.digest('SHA-256', bytes));

/** The file's name without its extension, as the book's first title (the admin may rename). */
export const bookTitleOf = (name: string): string =>
  name
    .trim()
    .replace(/\.pdf$/i, '')
    .trim()
    .slice(0, BOOK_TITLE_MAX) || 'PDF';

/** Over settings.books_max_mb: refused before anything is sent. */
export const tooLarge = (size: number, maxMb: number): boolean => size > maxMb * MiB;

const FAILURES: Readonly<Record<string, BookUploadState>> = {
  book_not_pdf: 'not_pdf',
  book_too_large: 'too_large',
};

/** Why an upload failed, as the sheet says it. */
export const failureOf = (error: unknown): BookUploadState =>
  FAILURES[apiErrorCode(error) ?? ''] ?? 'failed';

/**
 * A teacher's own book (docs/74 «Upload»): a slot for <id>/<version>/source.pdf, the PUT, then
 * «uploaded», which checks the file is a PDF and queues the render job.
 */
export async function uploadOwnBook(deps: BookUploadDeps, file: PickedFile): Promise<LessonBook> {
  const bytes = await file.arrayBuffer();
  const body = { title: bookTitleOf(file.name), version: await sha256Hex(bytes), size: file.size };
  const ticket = await deps.call({ route: ownBookRoutes.uploadUrl, body });
  const stored = await deps.upload(ticket.upload, { body: bytes, contentType: PDF });
  if (stored.error) throw stored.error;
  return deps.call({ route: bookLibraryRoutes.uploaded, params: { id: ticket.book.id } });
}
