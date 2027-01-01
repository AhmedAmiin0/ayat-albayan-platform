import type { RouteKey } from '@ab/core';
import type { RoomTarget } from '@ab/schedule';
import type {
  BookPages,
  BookPagesRequest,
  BookTextRequest,
  LessonRoomBookList,
  lessonBookRoutes,
  meetingBookRoutes,
  MeetingRoomBookList,
  SignedBookPage,
  TypedBookText,
} from '@ab/shared';
import type { RouteQueryContext } from '../../../../core/query';

/** A room's books; only a meeting's list says whether an upload shows there, and where it goes. */
export type RoomBookList = LessonRoomBookList &
  Partial<Pick<MeetingRoomBookList, 'can_upload' | 'uploads_to_library'>>;

interface BookRead<B> {
  params: { id: string; bookId: string };
  body: B;
  signal: AbortSignal | undefined;
}

/** One kind of room's three book reads. */
export interface BookReads {
  list: (id: string) => {
    queryKey: unknown[];
    queryFn: (context?: RouteQueryContext) => Promise<RoomBookList>;
  };
  pages: (input: BookRead<BookPagesRequest>) => Promise<BookPages>;
  text: (input: BookRead<BookTextRequest>) => Promise<TypedBookText>;
}

export type BookPagesKey = readonly ['books', string, string, 'page'];
export type BookPageKey = readonly ['books', string, string, 'page', number];
export type BookTextKey = readonly ['books', string, string, 'text'];

export interface BookKeys {
  /** GET /lessons/:id/books: the route's own key. */
  lesson: RouteKey<(typeof lessonBookRoutes)['list']>;
  /** GET /meetings/:id/books: the route's own key. */
  meeting: RouteKey<(typeof meetingBookRoutes)['list']>;
  /** Every cached page of one version of a book. */
  pages: (bookId: string, version: string) => BookPagesKey;
  page: (bookId: string, version: string, page: number) => BookPageKey;
  /** One version of a typed book's text. */
  text: (bookId: string, version: string) => BookTextKey;
}

/** The list read again while an own upload is processing (preparingEvery). */
export type RoomBooksQuery = ReturnType<BookReads['list']> & {
  refetchInterval: (query: { state: { data: RoomBookList | undefined } }) => number | false;
};

/** Where the room reads a book's pages: its lesson or meeting, and this viewer's room token. */
export interface BookRoomAccess {
  target: RoomTarget;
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
