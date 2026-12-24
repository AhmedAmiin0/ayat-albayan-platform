import { bookLibraryRoutes, type LessonBookList } from '@ab/shared';
import type { Call } from '../../../core/http';
import { routeQuery } from '../../../core/query';
import type { BookLibraryQuery, BookTextQuery } from './book-library.types';

/** Rows change only by the admin's own writes, which invalidate, or by the render job. */
const FRESH_MS = 60_000;
const PROCESSING_EVERY_MS = 10_000;

export const bookLibraryKeys = bookLibraryRoutes.list.key;

const anyProcessing = (list: LessonBookList | undefined): boolean =>
  (list?.books ?? []).some((book) => book.status === 'processing');

export function bookLibraryQueryOptions(call: Call): BookLibraryQuery {
  return {
    ...routeQuery(call, bookLibraryRoutes.list, {}),
    staleTime: FRESH_MS,
    // poll: no Realtime channel carries domain events (lesson_book.updated) to staff clients yet,
    // so a book the render job is processing is read again until it is ready or failed.
    refetchInterval: (query) => (anyProcessing(query.state.data) ? PROCESSING_EVERY_MS : false),
  };
}

/** A typed book's text changes only with a new version, which a new seed brings. */
const TEXT_FRESH_MS = 10 * 60_000;

/** GET /books/:id/text: the admin reads a typed book, switched on or not (docs/74 Phase 2). */
export const bookTextQueryOptions = (call: Call, bookId: string): BookTextQuery => ({
  ...routeQuery(call, bookLibraryRoutes.text, { id: bookId }),
  staleTime: TEXT_FRESH_MS,
});
