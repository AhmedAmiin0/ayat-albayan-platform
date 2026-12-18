import { bookLibraryQueryOptions, bookLibraryWrites, subtleSha256 } from '@ab/client-core';
import type { QueryClient } from '@tanstack/react-query';
import { call } from '@ab/web-kit';
import { uploadSigned } from '@/lib/storage/upload-slot';

/** GET /books: every book of the library (books.manage). */
export const bookLibraryQuery = bookLibraryQueryOptions(call);

/** Upload, assign, rename or switch, retry; each reads the library again. */
export const bookWrites = (client: QueryClient) =>
  bookLibraryWrites({
    call,
    upload: uploadSigned,
    sha256: subtleSha256,
    invalidate: (queryKey) => client.invalidateQueries({ queryKey }),
  });
