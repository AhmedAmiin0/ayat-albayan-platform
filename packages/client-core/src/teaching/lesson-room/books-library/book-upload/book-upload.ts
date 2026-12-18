import { BOOK_MAX_MB_CEILING, type LessonBook } from '@ab/shared';
import { z } from 'zod';
import { knownApiCode } from '../../../../core/http';
import { bookUploadProblemSchema, type BookUploadProblem } from './book-upload.schemas';
import type { BookUploadDeps, BookUploadInput, PickedBook } from './book-upload.types';

// Checked → hashed → slot → PUT → «uploaded» (docs/74 «PDF to pages»); the API checks the
// type and size again and reads the file's first bytes, so these checks only save a wasted upload.

const MiB = 1024 * 1024;
const PDF = 'application/pdf';

/** A refusal before or during the upload, by its problem. */
export class BookUploadError extends Error {
  readonly problem: BookUploadProblem;

  constructor(problem: BookUploadProblem) {
    super(problem);
    this.problem = problem;
  }
}

/** The local checks' messages and the API's refusal codes, by the problem the screen names. */
const PROBLEM_OF = z.record(z.string(), bookUploadProblemSchema).readonly().decode({
  type: 'type',
  too_large: 'too_large',
  book_not_pdf: 'type',
  book_too_large: 'too_large',
});

const fileRules = (maxMb: number) =>
  z.object({
    mime: z.literal(PDF, { message: 'type' }),
    size: z
      .int()
      .min(1, { message: 'type' })
      .max(Math.min(maxMb, BOOK_MAX_MB_CEILING) * MiB, { message: 'too_large' }),
  });

/** null when the file may go; else the reason the screen shows. */
export function bookFileProblem(
  file: Pick<PickedBook, 'mime' | 'size'>,
  maxMb: number,
): BookUploadProblem | null {
  const parsed = fileRules(maxMb).safeParse(file);
  return parsed.success ? null : (PROBLEM_OF[parsed.error.issues[0]?.message ?? ''] ?? 'type');
}

/** Why an upload failed, as the screen says it: a local refusal, an API refusal or the upload. */
export function bookUploadProblem(error: unknown): BookUploadProblem {
  if (error instanceof BookUploadError) return error.problem;
  return PROBLEM_OF[knownApiCode(error, PROBLEM_OF) ?? ''] ?? 'failed';
}

/** The book as «uploaded» answers it (processing); throws BookUploadError on a refusal. */
export async function uploadBook(
  deps: BookUploadDeps,
  input: BookUploadInput,
): Promise<LessonBook> {
  const problem = bookFileProblem(input.file, input.maxMb);
  if (problem) throw new BookUploadError(problem);
  const stage = input.onStage ?? (() => undefined);
  stage('hashing');
  const bytes = await input.file.read();
  const version = await deps.sha256(bytes);
  const ticket = await deps.api.uploadUrl({ title: input.title, version, size: input.file.size });
  stage('uploading');
  const { error } = await deps.upload(ticket.upload, { body: bytes, contentType: PDF });
  if (error) throw new BookUploadError('failed');
  stage('processing');
  return deps.api.uploaded(ticket.book.id);
}
