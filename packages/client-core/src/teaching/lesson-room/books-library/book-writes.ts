import { bookLibraryCalls } from './book-library.calls';
import { bookLibraryKeys } from './book-library.query-options';
import type { BookLibraryWrites, BookWritePorts } from './book-library.types';
import { uploadBook } from './book-upload';

/** Upload, assign, rename or switch, retry: each reads the library again on success. */
export function bookLibraryWrites(ports: BookWritePorts): BookLibraryWrites {
  const api = bookLibraryCalls(ports.call);
  const deps = { api, upload: ports.upload, sha256: ports.sha256 };
  const onSuccess = () => ports.invalidate(bookLibraryKeys.all);
  return {
    upload: { mutationFn: (input) => uploadBook(deps, input), onSuccess },
    assign: { mutationFn: api.assign, onSuccess },
    patch: { mutationFn: api.patch, onSuccess },
    retry: { mutationFn: api.retry, onSuccess },
  };
}
