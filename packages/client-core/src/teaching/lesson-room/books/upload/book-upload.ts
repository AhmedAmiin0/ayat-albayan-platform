import { BOOK_TITLE_MAX, bookLibraryRoutes, ownBookRoutes, type LessonBook } from '@ab/shared';
import { z } from 'zod';
import { apiErrorCode } from '../../../../core/http';
import { bookFileProblem, subtleSha256 } from '../../books-library/book-upload';
import type {
  BookUploadDeps,
  BookUploadState,
  BookUploadSteps,
  PickedFile,
} from './book-upload.types';

const PDF = 'application/pdf';
const QUIET: BookUploadSteps = { onStage: () => undefined, onProgress: () => undefined };

/** The file's name without its extension, as the book's first title (the admin may rename). */
export const bookTitleOf = (name: string): string =>
  name
    .trim()
    .replace(/\.pdf$/i, '')
    .trim()
    .slice(0, BOOK_TITLE_MAX) || 'PDF';

const REFUSALS = z
  .record(z.enum(['type', 'too_large', 'failed']), z.enum(['not_pdf', 'too_large', 'failed']))
  .readonly()
  .decode({ type: 'not_pdf', too_large: 'too_large', failed: 'failed' });

/** Some systems give a PDF no MIME type: its name decides then; the API reads its bytes anyway. */
const mimeOf = (file: Pick<PickedFile, 'type' | 'name'>): string =>
  file.type || (/\.pdf$/i.test(file.name.trim()) ? PDF : '');

/** Why the file may not go, checked on the device before its bytes are read; null when it may. */
export function refusalOf(
  file: Pick<PickedFile, 'type' | 'size' | 'name'>,
  maxMb: number,
): BookUploadState | null {
  const problem = bookFileProblem({ mime: mimeOf(file), size: file.size }, maxMb);
  return problem === null ? null : REFUSALS[problem];
}

const FAILURES: Readonly<Record<string, BookUploadState>> = {
  book_not_pdf: 'not_pdf',
  book_too_large: 'too_large',
  not_a_teacher: 'not_teacher',
};

/** Why an upload failed, as the sheet says it. */
export const failureOf = (error: unknown): BookUploadState =>
  FAILURES[apiErrorCode(error) ?? ''] ?? 'failed';

/**
 * A teacher's own book (docs/74 «Upload»): its hash, a slot for <id>/<version>/source.pdf, the
 * PUT, then «uploaded», which checks the file is a PDF and queues the render job.
 */
export async function uploadOwnBook(
  deps: BookUploadDeps,
  file: PickedFile,
  steps: BookUploadSteps = QUIET,
): Promise<LessonBook> {
  steps.onStage('hashing');
  const bytes = await file.arrayBuffer();
  const version = await (deps.sha256 ?? subtleSha256)(bytes, steps.onProgress);
  const body = { title: bookTitleOf(file.name), version, size: file.size };
  const ticket = await deps.call({ route: ownBookRoutes.uploadUrl, body });
  steps.onStage('busy');
  const stored = await deps.upload(ticket.upload, { body: bytes, contentType: PDF });
  if (stored.error) throw stored.error;
  return deps.call({ route: bookLibraryRoutes.uploaded, params: { id: ticket.book.id } });
}
