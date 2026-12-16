import { ApiError } from '@ab/mobile-kit';

/** Unknown, another family's or withdrawn: the api answers these alike. */
const GONE = new Set([404, 410]);

export const isGoneLink = (error: Error | null): boolean =>
  error instanceof ApiError && GONE.has(error.status);
