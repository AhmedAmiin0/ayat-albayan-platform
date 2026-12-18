import { bookLibraryRoutes as routes } from '@ab/shared';
import type { Call } from '../../../core/http';
import type { BookLibraryCalls } from './book-library.types';

export function bookLibraryCalls(call: Call): BookLibraryCalls {
  return {
    uploadUrl: (body) => call({ route: routes.uploadUrl, body }),
    uploaded: (id) => call({ route: routes.uploaded, params: { id } }),
    assign: ({ id, body }) => call({ route: routes.assign, params: { id }, body }),
    patch: ({ id, body }) => call({ route: routes.patch, params: { id }, body }),
    retry: (id) => call({ route: routes.retry, params: { id } }),
  };
}
