import { bookLibraryRoutes, type LessonBookList } from '@ab/shared';
import type { Call } from '../../../core/http';
import { routeQuery } from '../../../core/query';
import type { BookLibraryQuery } from './book-library.types';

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
