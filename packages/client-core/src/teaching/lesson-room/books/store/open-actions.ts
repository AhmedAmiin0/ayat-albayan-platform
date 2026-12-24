import type { BookMessage } from '@ab/shared';
import type { BookState, OpenBook } from '../model';
import { isImageBook } from '../model/book-state';

/**
 * A phone from before typed books drops a typed book's `open` (strict parse), so it would keep
 * the PDF on screen and follow the typed book's page turns on it: a typed book opened over a PDF
 * closes the PDF first (docs/74 Phase 2).
 */
export function openMessages(state: BookState, book: OpenBook, page: number): BookMessage[] {
  const typed = book.typed === true;
  const open: BookMessage = {
    t: 'open',
    b: book.id,
    v: book.version,
    p: page,
    ...(typed && { k: 'text' as const }),
  };
  return typed && isImageBook(state.book) ? [{ t: 'close' }, open] : [open];
}
