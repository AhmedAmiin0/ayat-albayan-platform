import type { PickRead, PickState } from './PickSheet.types';

interface Read {
  data: unknown;
  isError: boolean;
  refetch: () => Promise<unknown>;
}

/** Choices already read stay shown through a failed refresh; only nothing read is «failed». */
function stateOf(read: Read): PickState {
  if (read.data !== undefined) return 'done';
  return read.isError ? 'failed' : 'loading';
}

/** A query as the sheet needs it: where it stands, and a retry. */
export const pickRead = (read: Read): PickRead => ({
  state: stateOf(read),
  onRetry: () => void read.refetch(),
});
