import type { RouteKey } from '@ab/core';
import type { lessonBookRoutes, SignedBookPage, TypedBookText } from '@ab/shared';
import type { RouteQueryContext, RouteQueryOptions } from '../../../../core/query';

type Routes = typeof lessonBookRoutes;

export type BookPagesKey = readonly ['books', string, string, 'page'];
export type BookPageKey = readonly ['books', string, string, 'page', number];
export type BookTextKey = readonly ['books', string, string, 'text'];

export interface BookKeys {
  /** GET /lessons/:id/books: the route's own key. */
  lesson: RouteKey<Routes['list']>;
  /** Every cached page of one version of a book. */
  pages: (bookId: string, version: string) => BookPagesKey;
  page: (bookId: string, version: string, page: number) => BookPageKey;
  /** One version of a typed book's text. */
  text: (bookId: string, version: string) => BookTextKey;
}

export type LessonBooksQuery = RouteQueryOptions<Routes['list']>;

/** Where the room reads a book's pages: the lesson and this viewer's LiveKit room token. */
export interface BookRoomAccess {
  lessonId: string;
  token: string;
}

/** One page of one version of a book, read with the room's access. */
export interface BookPageAt extends BookRoomAccess {
  bookId: string;
  version: string;
  page: number;
}

/** A page's signed image and the book's page count. */
export interface BookPageView {
  page: SignedBookPage;
  count: number;
}

export interface BookPageQuery {
  queryKey: BookPageKey;
  queryFn: (context?: RouteQueryContext) => Promise<BookPageView>;
  staleTime: number;
  gcTime: number;
  meta: { noPersist: true };
}

/** One version of a typed book, read with the room's access. */
export interface TypedTextAt extends BookRoomAccess {
  bookId: string;
  version: string;
}

export interface TypedTextQuery {
  queryKey: BookTextKey;
  queryFn: (context?: RouteQueryContext) => Promise<TypedBookText>;
  staleTime: number;
}
