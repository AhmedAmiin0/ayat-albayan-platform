import type { BuildInput, UpdateSource } from '@ab/client-core';

/** What the app asks of its over-the-air updates; only an adapter talks to the platform. */
export interface UpdatesPort extends UpdateSource {
  /** Applies the downloaded update by restarting the app; rejects when the platform cannot. */
  reload(): Promise<void>;
  /** The build that runs now. */
  running(): BuildInput;
}

export type UpdatesAdapterKey = 'expo' | 'none';
