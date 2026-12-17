import type { StorePort } from './store.port';

/** Development builds and iOS: no Play build to count, so the gate never closes. */
export const noStore: StorePort = {
  build: () => null,
  open: () => Promise.resolve(),
};
