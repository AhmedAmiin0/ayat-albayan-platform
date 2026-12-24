export type GateKind = 'ready' | 'error' | 'loading';

/** Saved or fresh data shows (offline too); a failed first read is an error; else it loads. */
export const gateOf = (read: { data: unknown; isError: boolean }): GateKind => {
  if (read.data !== undefined) return 'ready';
  return read.isError ? 'error' : 'loading';
};
