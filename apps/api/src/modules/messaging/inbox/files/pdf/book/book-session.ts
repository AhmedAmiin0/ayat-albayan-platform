import { BOOK_MAX_BYTES_CEILING } from '@ab/shared';
import type { Readable } from 'node:stream';
import { z } from 'zod';
import { storedBook, storeBook } from './book-file';
import { bookPageCountAt, pageAnswer, renderBookPageAt } from './book-render';
import type { HttpAnswer } from '@ab/core';
import type { BookOp, StoreResult } from './book.types';

// A book rendered from one stored copy (docs/74): /book-open writes the PDF to disk once and
// answers its page count; each /book-at renders one page from that file, so a 50 MB book is
// sent to ayat-pdf once instead of once per page.

/** A refused body's status; a body cut off (the worker went away) is answered as too large. */
const REFUSED = z
  .record(z.enum(['mismatch', 'too_large', 'cut']), z.int())
  .readonly()
  .decode({ mismatch: 400, too_large: 413, cut: 413 });

type OpenOp = Extract<BookOp, { op: 'book-open' }>;
type AtOp = Extract<BookOp, { op: 'book-at' }>;

const refused = (result: Exclude<StoreResult, 'stored'>): HttpAnswer => ({
  status: REFUSED[result],
  body: { error: result },
});

/** Stores the body as the version's book; its pdfinfo page count (0: locked or broken). */
export async function openBook(op: OpenOp, body: Readable, dir?: string): Promise<HttpAnswer> {
  const max = BOOK_MAX_BYTES_CEILING;
  const result = await storeBook(body, { version: op.version, max, ...(dir && { dir }) });
  if (result !== 'stored') return refused(result);
  const path = (await storedBook(op.version, dir)) ?? '';
  return { status: 200, body: { pages: await bookPageCountAt(path) } };
}

/** One page of the stored book; 409 not_open once it is gone (a restart, another book stored). */
export async function pageOfStored(op: AtOp, dir?: string): Promise<HttpAnswer> {
  const path = await storedBook(op.version, dir);
  if (path === null) return { status: 409, body: { error: 'not_open' } };
  return { status: 200, body: pageAnswer(await renderBookPageAt(path, { page: op.page })) };
}
