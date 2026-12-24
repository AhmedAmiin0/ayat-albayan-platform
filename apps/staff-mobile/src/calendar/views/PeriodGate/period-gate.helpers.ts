import type { ReadState } from '@ab/mobile-kit';

interface GateRead {
  data: unknown;
  isError: boolean;
  isPlaceholderData?: boolean;
}

/** Kept data is another period's: showing it would tell an empty day or week that is not known. */
const shownData = (read: GateRead) => read.data !== undefined && read.isPlaceholderData !== true;

/** Saved or fresh data shows (offline too); a failed first read is an error; else it loads. */
export const gateOf = (read: GateRead): ReadState => {
  if (shownData(read)) return 'ready';
  return read.isError ? 'error' : 'loading';
};
