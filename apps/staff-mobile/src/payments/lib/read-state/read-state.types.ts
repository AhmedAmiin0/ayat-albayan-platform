import type { FetchStatus } from '@tanstack/react-query';

/** What the last read of the money came to: only `current` figures can take a new payment. */
export type ReadState = 'current' | 'failed' | 'offline' | 'reading';

export interface LastRead {
  error: Error | null;
  fetchStatus: FetchStatus;
}

export interface Waits {
  /** The figures could not be read: a form offers to read them again. */
  unread: boolean;
  reading: boolean;
}
