import { deviceKey } from '@ab/core';
import { z } from 'zod';
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware';
import { createStore } from 'zustand/vanilla';
import { quietStorage } from '../../../../core/storage';
import type { InboxDensity, InboxDensityStore } from './inbox-density.types';

export const INBOX_DENSITY_KEY = deviceKey('inboxDensity');

const savedDensity = z.object({ compact: z.boolean() });
type SavedDensity = z.infer<typeof savedDensity>;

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
