import {
  lessonBookRoutes,
  type BookPages,
  type LessonRoomBookList,
  type TypedBookText,
} from '@ab/shared';
import type { Call } from '../../../../core/http';
import { routeQuery } from '../../../../core/query';
import { bookKeys } from './books.keys';
import type {
  BookPageAt,
  BookPageQuery,
  BookPageView,
  LessonBooksQuery,
  TypedTextAt,
  TypedTextQuery,
} from './books-pages.types';

/**
 * A page's URL is signed for 10 minutes (docs/74), so its read stays fresh a little less; the
 * image behind it never changes and the browser keeps it as immutable.
 */
export const BOOK_PAGE_STALE_MS = 8 * 60_000;
const BOOK_PAGE_GC_MS = 10 * 60_000;

export const BOOK_PREPARING_EVERY_MS = 4000;

const preparing = (list: LessonRoomBookList | undefined): boolean =>
  (list?.own_pending ?? []).some((book) => book.status === 'processing');

/** How soon the sheet reads its list again: only while the teacher's own book is processing. */
export const preparingEvery = (list: LessonRoomBookList | undefined): number | false =>
  preparing(list) ? BOOK_PREPARING_EVERY_MS : false;

/** GET /lessons/:id/books?typed=1: what the lesson's teacher may open now, typed books too. */
export const lessonBooksQuery = (call: Call, lessonId: string): LessonBooksQuery => ({
  ...routeQuery(call, lessonBookRoutes.list, { id: lessonId, typed: '1' }),
  // poll: no Realtime channel carries lesson_book.updated to staff clients yet; read again only
  // while the sheet is open (its query is enabled) and the teacher's own upload is processing.
  refetchInterval: (query) => preparingEvery(query.state.data),
});

function pageOf(answer: BookPages, page: number): BookPageView {
  const signed = answer.pages.find((p) => p.page === page);
  if (!signed) throw new Error('book_page_missing');
  return { page: signed, count: answer.page_count };
}

/** One page's signed image; the room token goes in the body, never in a URL or the key. */
export function bookPageQuery(call: Call, at: BookPageAt): BookPageQuery {
  const params = { id: at.lessonId, bookId: at.bookId };
  const body = { room_token: at.token, from: at.page, to: at.page };
  return {
    queryKey: bookKeys.page(at.bookId, at.version, at.page),
    queryFn: async (context) =>
      pageOf(
        await call({ route: lessonBookRoutes.pages, params, body, signal: context?.signal }),
        at.page,
      ),
    staleTime: BOOK_PAGE_STALE_MS,
    gcTime: BOOK_PAGE_GC_MS,
    // Signed URLs live in memory only, never in a persisted cache.
    meta: { noPersist: true },
  };
}

function sameVersion(answer: TypedBookText, version: string): TypedBookText {
  if (answer.version !== version) throw new Error('book_text_version');
  return answer;
}

/**
 * A typed book's text at one version (docs/74 Phase 2), read with the room's token in the body. A
 * version's text never changes, so it is read once per room and kept.
 */
export function typedTextQuery(call: Call, at: TypedTextAt): TypedTextQuery {
  const params = { id: at.lessonId, bookId: at.bookId };
  const body = { room_token: at.token };
  return {
    queryKey: bookKeys.text(at.bookId, at.version),
    queryFn: async (context) =>
      sameVersion(
        await call({ route: lessonBookRoutes.text, params, body, signal: context?.signal }),
        at.version,
      ),
    staleTime: Number.POSITIVE_INFINITY,
  };
}
