import type { ScheduleStorage } from './schedule-view.types';

/** Private windows and blocked site data throw on access: the choice then lasts this visit. */
function safely<T>(run: (storage: Storage) => T, fallback: T): T {
  try {
    return run(window.localStorage);
  } catch {
    return fallback;
  }
}

/** The schedule's saved view on the web: this browser's localStorage. */
export const webScheduleStorage: ScheduleStorage = {
  getItem: (key) => safely((s) => s.getItem(key), null),
  setItem: (key, value) => safely((s) => s.setItem(key, value), undefined),
  removeItem: (key) => safely((s) => s.removeItem(key), undefined),
};
