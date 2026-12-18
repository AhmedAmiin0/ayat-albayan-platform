import { z } from 'zod';
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware';
import { createStore } from 'zustand/vanilla';
import type { InboxDensity, InboxDensityStore } from './inbox-density.types';

export const INBOX_DENSITY_KEY = 'ab.inbox.density';

const savedDensity = z.object({ compact: z.boolean() });
type SavedDensity = z.infer<typeof savedDensity>;

const quiet = <T>(run: () => T, fallback: T): T => {
  try {
    return run();
  } catch {
    return fallback;
  }
};

/** A blocked or full storage keeps the choice for this run only. */
const quietStorage = (storage: StateStorage): StateStorage => ({
  getItem: (name) => quiet(() => storage.getItem(name), null),
  setItem: (name, value) => quiet(() => storage.setItem(name, value), undefined),
  removeItem: (name) => quiet(() => storage.removeItem(name), undefined),
});

const merge = (saved: unknown, current: InboxDensity): InboxDensity => {
  const parsed = savedDensity.safeParse(saved);
  return parsed.success ? { ...current, ...parsed.data } : current;
};

/** The chat list's density, per device (docs/77 §6): roomy until switched. */
export function createInboxDensity(storage: StateStorage): InboxDensityStore {
  return createStore<InboxDensity>()(
    persist((set) => ({ compact: false, setCompact: (compact) => set({ compact }) }), {
      name: INBOX_DENSITY_KEY,
      version: 1,
      storage: createJSONStorage<SavedDensity>(() => quietStorage(storage)),
      partialize: (s) => ({ compact: s.compact }),
      merge,
    }),
  );
}
