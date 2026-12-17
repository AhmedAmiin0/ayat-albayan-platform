import { createStore, type StoreApi } from 'zustand/vanilla';
import { persist, type PersistOptions, type PersistStorage } from 'zustand/middleware';
import { initialMushafState, isLeader, type MushafSender, type MushafState } from '../model';
import { withLeader } from '../model/mushaf-state';
import { savedMushaf, savedMushafValue, type SavedMushaf } from './mushaf-saved.schemas';
import type { MushafSaved, MushafStorage, SavedPage } from './mushaf-store.types';

const VERSION = 1;

const parseJson: (text: string) => unknown = JSON.parse;

function readSaved(raw: string | null) {
  try {
    const parsed = savedMushafValue.safeParse(raw === null ? null : parseJson(raw));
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

function persistStorage(storage: MushafStorage): PersistStorage<SavedMushaf> {
  return {
    getItem: (name) => {
      const raw = storage.getItem(name);
      return typeof raw === 'string' || raw === null
        ? readSaved(raw)
        : Promise.resolve(raw).then(readSaved, () => null);
    },
    setItem: (name, value) => quietly(() => storage.setItem(name, JSON.stringify(value))),
    removeItem: (name) => quietly(() => storage.removeItem(name)),
  };
}

const partialize = (s: MushafState): SavedMushaf => ({
  open: s.open,
  page: s.page,
  follow: s.follow,
  studentPerm: s.studentPerm,
  marks: s.marks,
  shades: s.shades,
});

function merge(persisted: unknown, current: MushafState): MushafState {
  const parsed = savedMushaf.safeParse(persisted);
  return parsed.success
    ? { ...current, ...parsed.data, local: withLeader(parsed.data.page) }
    : current;
}

const nameOf = (saved: Pick<MushafSaved, 'key'>): string => `mushaf:${saved.key}`;

/** Drops a room's saved page without its store (the room ended and its page is gone). */
export const forgetSavedMushaf = (saved: MushafSaved): void =>
  quietly(() => saved.storage.removeItem(nameOf(saved)));

const optionsOf = (saved: MushafSaved): PersistOptions<MushafState, SavedMushaf> => ({
  name: nameOf(saved),
  version: VERSION,
  storage: persistStorage(saved.storage),
  partialize,
  merge,
});

const unsaved = (page: number): SavedPage => ({
  state: createStore<MushafState>()(() => initialMushafState(page)),
  whenReady: (run) => {
    run();
    return () => undefined;
  },
  forget: () => undefined,
});

function persisted(page: number, saved: MushafSaved): SavedPage {
  const state = createStore<MushafState>()(
    persist(() => initialMushafState(page), optionsOf(saved)),
  );
  const ready = (run: () => void) => (state.persist.hasHydrated() ? run() : undefined);
  return {
    state: state satisfies StoreApi<MushafState>,
    whenReady: (run) => {
      const off = state.persist.onFinishHydration(() => run());
      ready(run);
      return off;
    },
    forget: () => state.persist.clearStorage(),
  };
}

/**
 * The page state of one viewer. A leader's is kept per room (`saved`), so a reload comes back
 * with its marks; nobody else's is, since only a leader's page is the room's truth.
 */
export function pageState(me: MushafSender, page: number, saved?: MushafSaved): SavedPage {
  return saved && isLeader(me.role) ? persisted(page, saved) : unsaved(page);
}
