import type { FetchStatus } from '@tanstack/react-query';

export interface LastRead {
  error: Error | null;
  fetchStatus: FetchStatus;
}
