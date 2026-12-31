import { academyKey } from '@ab/core';
import type { PersistOptions } from 'zustand/middleware';
import { initialMushafState, isLeader, type MushafSender, type MushafState } from '../model';
import { withLeader } from '../model/mushaf-state';
import { savedMushaf, savedMushafValue, type SavedMushaf } from './mushaf-saved.schemas';
import type { MushafSaved, SavedPage } from './mushaf-store.types';
import { forgetSavedItem, persistedState, savedStorage, unsavedState } from './saved-state';

const VERSION = 1;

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

const nameOf = (saved: Pick<MushafSaved, 'key'>): string =>
  academyKey('mushaf', { part: saved.key });

/** Drops a room's saved page without its store (the room ended and its page is gone). */
export const forgetSavedMushaf = (saved: MushafSaved): void =>
  forgetSavedItem(saved.storage, nameOf(saved));

const optionsOf = (saved: MushafSaved): PersistOptions<MushafState, SavedMushaf> => ({
  name: nameOf(saved),
  version: VERSION,
  storage: savedStorage(saved.storage, savedMushafValue),
  partialize,
  merge,
});

/**
 * The page state of one viewer. A leader's is kept per room (`saved`), so a reload comes back
 * with its marks; nobody else's is, since only a leader's page is the room's truth.
 */
export function pageState(me: MushafSender, page: number, saved?: MushafSaved): SavedPage {
  const initial = () => initialMushafState(page);
  return saved && isLeader(me.role)
    ? persistedState(initial, optionsOf(saved))
    : unsavedState(initial);
}
