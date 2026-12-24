import type { RouteBody, RouteResult, RouteSpec } from '@ab/core';
import type { bookLibraryRoutes, LessonBook, LessonBookList } from '@ab/shared';
import type { Call } from '../../../core/http';
import type { RouteQueryContext, RouteQueryOptions } from '../../../core/query';
import type { BookUploadDeps, BookUploadInput } from './book-upload/book-upload.types';

type Routes = typeof bookLibraryRoutes;
type Answer<R extends RouteSpec> = Promise<RouteResult<R>>;

export interface BookAssignInput {
  id: string;
  body: RouteBody<Routes['assign']>;
}

export interface BookPatchInput {
  id: string;
  body: RouteBody<Routes['patch']>;
}

/** The admin library's writes (docs/74 «Library»); nothing is ever deleted. */
export interface BookLibraryCalls {
  uploadUrl: (body: RouteBody<Routes['uploadUrl']>) => Answer<Routes['uploadUrl']>;
  uploaded: (id: string) => Answer<Routes['uploaded']>;
  assign: (input: BookAssignInput) => Answer<Routes['assign']>;
  patch: (input: BookPatchInput) => Answer<Routes['patch']>;
  retry: (id: string) => Answer<Routes['retry']>;
}

/** The part of TanStack's query a refetchInterval reads. */
export interface ListQueryState {
  state: { data: LessonBookList | undefined };
}

export interface BookLibraryQuery {
  queryKey: unknown[];
  queryFn: (context?: RouteQueryContext) => Promise<LessonBookList>;
  staleTime: number;
  refetchInterval: (query: ListQueryState) => number | false;
}

/** `invalidate`: the app's QueryClient.invalidateQueries by key. */
export interface BookWritePorts extends Pick<BookUploadDeps, 'upload' | 'sha256'> {
  call: Call;
  invalidate: (key: readonly unknown[]) => Promise<void>;
}

interface Write<I> {
  mutationFn: (input: I) => Promise<LessonBook>;
  /** The library reads again. */
  onSuccess: (book: LessonBook) => Promise<void>;
}

/** TanStack mutation options of the library's writes. */
export interface BookLibraryWrites {
  upload: Write<BookUploadInput>;
  assign: Write<BookAssignInput>;
  patch: Write<BookPatchInput>;
  retry: Write<string>;
}

/** GET /books/:id/text: a typed book's text for the admin's reader (docs/74 Phase 2). */
export type BookTextQuery = RouteQueryOptions<Routes['text']> & { staleTime: number };
