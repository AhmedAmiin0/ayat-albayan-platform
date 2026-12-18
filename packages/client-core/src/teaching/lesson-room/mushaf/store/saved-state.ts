import type { z } from 'zod';
import {
  persist,
  type PersistOptions,
  type PersistStorage,
  type StorageValue,
} from 'zustand/middleware';
import { createStore } from 'zustand/vanilla';
import type { MushafStorage, SavedState } from './mushaf-store.types';

// A leader's shared page (the mushaf, a book) kept per room across a reload, read back through
// its zod schema; a storage that is full, blocked or holds something else never stops the room.

const parseJson: (text: string) => unknown = JSON.parse;

function readSaved<P>(raw: string | null, value: z.ZodType<StorageValue<P>>) {
  try {
    const parsed = value.safeParse(raw === null ? null : parseJson(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

/** A storage that never throws: a full or blocked storage keeps only this run's page. */
function quietly(run: () => unknown): void {
  try {
    void Promise.resolve(run()).catch(() => undefined);
  } catch {
    // The page goes on unsaved.
  }
}

/** `storage` (sync or async) as the persist middleware's, each read checked by `value`. */
export function savedStorage<P>(
  storage: MushafStorage,
  value: z.ZodType<StorageValue<P>>,
): PersistStorage<P> {
  return {
    getItem: (name) => {
      const raw = storage.getItem(name);
      return typeof raw === 'string' || raw === null
        ? readSaved(raw, value)
        : Promise.resolve(raw).then((r) => readSaved(r, value), () => null);
    },
    setItem: (name, item) => quietly(() => storage.setItem(name, JSON.stringify(item))),
    removeItem: (name) => quietly(() => storage.removeItem(name)),
  };
}

/** Drops a room's saved page without its store (the room ended and its page is gone). */
export const forgetSavedItem = (storage: MushafStorage, name: string): void =>
  quietly(() => storage.removeItem(name));

export const unsavedState = <S>(initial: () => S): SavedState<S> => ({
  state: createStore<S>()(initial),
  whenReady: (run) => {
    run();
    return () => undefined;
  },
  forget: () => undefined,
});

/** Ready once the saved page is read back: at once from a sync storage, later from an async one. */
export function persistedState<S, P>(
  initial: () => S,
  options: PersistOptions<S, P>,
): SavedState<S> {
  const state = createStore<S>()(persist(initial, options));
  const ready = (run: () => void) => (state.persist.hasHydrated() ? run() : undefined);
  return {
    state,
    whenReady: (run) => {
      const off = state.persist.onFinishHydration(() => run());
      ready(run);
      return off;
    },
    forget: () => state.persist.clearStorage(),
  };
}
