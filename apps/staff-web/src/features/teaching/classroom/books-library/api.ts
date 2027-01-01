import {
  bookLibraryQueryOptions,
  bookLibraryWrites,
  bookTextQueryOptions,
  subtleSha256,
} from '@ab/client-core';
import type { QueryClient } from '@tanstack/react-query';
import { call } from '@ab/web-kit';
import { uploadSigned } from '@/lib/storage/upload-slot';

/** GET /books: every book of the library (books.manage). */
export const bookLibraryQuery = bookLibraryQueryOptions(call);

/** GET /books/:id/text: a typed book's text, read before it is switched on (docs/74 Phase 2). */
export const bookTextQuery = (bookId: string) => bookTextQueryOptions(call, bookId);

/** Upload, assign, rename or switch, retry; each reads the library again. */
export const bookWrites = (client: QueryClient) =>
  bookLibraryWrites({
    call,
    upload: uploadSigned,
    sha256: subtleSha256,
    invalidate: (queryKey) => client.invalidateQueries({ queryKey }),
  });
