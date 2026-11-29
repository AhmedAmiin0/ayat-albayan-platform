import { binaryBuild } from './constants-build';
import type { UpdatesPort } from './updates.port';

/** Development builds and tests: nothing to fetch, the embedded bundle runs. */
export const noUpdates: UpdatesPort = {
  fetchIfAvailable: () => Promise.resolve('none'),
  reload: () => Promise.resolve(),
  running: () => ({ ...binaryBuild(), updateId: null, createdAt: null }),
};
