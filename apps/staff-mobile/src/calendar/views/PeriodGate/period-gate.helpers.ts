import type { ReadState } from '@ab/mobile-kit';

interface GateRead {
  data: unknown;
  isError: boolean;
  isPlaceholderData?: boolean;
}

/** Kept data is the last period's: a gate that waits for its own answer does not show it. */
const shownData = (read: GateRead, fresh: boolean) =>
  read.data !== undefined && !(fresh && read.isPlaceholderData === true);

/**
 * Saved, fresh or kept data shows (offline too; the last period stays while the next loads);
 * a failed first read is an error; else it loads.
 */
export const gateOf = (read: GateRead, o: { fresh?: boolean } = {}): ReadState => {
  if (shownData(read, o.fresh === true)) return 'ready';
  return read.isError ? 'error' : 'loading';
};
