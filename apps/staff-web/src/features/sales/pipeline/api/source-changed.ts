import { apiErrorCode } from '@ab/client-core';

/** The 409 of a route asked in the source not in use: the page reloads the public settings. */
export const isSourceChanged = (error: unknown): boolean =>
  apiErrorCode(error) === 'source_changed';

interface Read<T> {
  queryFn: () => Promise<T>;
}

/**
 * A read that tells the page when the stage source changed while it was open; the error still
 * reaches the query, so nothing is shown as loaded.
 */
export function sourceAware<T, R extends Read<T>>(read: R, onChanged: () => void): R {
  return {
    ...read,
    queryFn: () =>
      read.queryFn().catch((error: unknown) => {
        if (isSourceChanged(error)) onChanged();
        throw error;
      }),
  };
}
