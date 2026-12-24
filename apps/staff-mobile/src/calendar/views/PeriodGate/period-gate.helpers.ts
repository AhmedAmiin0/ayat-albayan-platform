import type { ReadState } from '@ab/mobile-kit';

/** Saved or fresh data shows (offline too); a failed first read is an error; else it loads. */
export const gateOf = (read: { data: unknown; isError: boolean }): ReadState => {
  if (read.data !== undefined) return 'ready';
  return read.isError ? 'error' : 'loading';
};
