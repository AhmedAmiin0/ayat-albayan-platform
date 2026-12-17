import type { MushafStorage } from '@ab/client-core/mushaf';

/** Private windows and blocked site data throw on access: the page then goes on unsaved. */
function safely<T>(run: (storage: Storage) => T, fallback: T): T {
  try {
    return run(window.localStorage);
  } catch {
    return fallback;
  }
}

/** The teacher's saved page on the web: this browser's localStorage. */
export const webMushafStorage: MushafStorage = {
  getItem: (key) => safely((s) => s.getItem(key), null),
  setItem: (key, value) => safely((s) => s.setItem(key, value), undefined),
  removeItem: (key) => safely((s) => s.removeItem(key), undefined),
};
