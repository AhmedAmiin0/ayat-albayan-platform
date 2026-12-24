import type { StateStorage } from 'zustand/middleware';

const quiet = <T>(run: () => T, fallback: T): T => {
  try {
    return run();
  } catch {
    return fallback;
  }
};

/** A blocked or full storage keeps a saved choice for this run only. */
export const quietStorage = (storage: StateStorage): StateStorage => ({
  getItem: (name) => quiet(() => storage.getItem(name), null),
  setItem: (name, value) => quiet(() => storage.setItem(name, value), undefined),
  removeItem: (name) => quiet(() => storage.removeItem(name), undefined),
});
