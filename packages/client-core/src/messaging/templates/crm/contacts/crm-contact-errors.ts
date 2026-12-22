import { ApiError } from '../../../../core/http';

/**
 * Only a 404 means the contact is gone (deleted, merged away or out of reach) and replaces a
 * cached copy; no answer or a server error keeps it and offers a retry (review 3.12).
 */
export const crmContactGone = (error: unknown): boolean =>
  error instanceof ApiError && error.status === 404;
