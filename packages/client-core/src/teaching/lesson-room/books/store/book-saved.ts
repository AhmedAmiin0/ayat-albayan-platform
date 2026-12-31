import { academyKey } from '@ab/core';
import type { PersistOptions } from 'zustand/middleware';
import {
  forgetSavedItem,
  isLeader,
  persistedState,
  savedStorage,
  unsavedState,
  type MushafSaved,
  type SavedState,
} from '../../mushaf';
import { initialBookState, type BookSender, type BookState } from '../model';
import { savedBook, savedBookValue, type SavedBook } from './book-saved.schemas';

const VERSION = 1;

const partialize = (s: BookState): SavedBook => ({
  book: s.book,
  page: s.page,
  studentPerm: s.studentPerm,
  marks: s.marks,
  bands: s.bands,
  words: s.words,
  notes: s.notes,
});

function merge(persisted: unknown, current: BookState): BookState {
  const parsed = savedBook.safeParse(persisted);
  return parsed.success ? { ...current, ...parsed.data } : current;
}

const nameOf = (saved: Pick<MushafSaved, 'key'>): string => academyKey('book', { part: saved.key });

/** Drops a room's saved book without its store (the room ended). */
export const forgetSavedBook = (saved: MushafSaved): void =>
  forgetSavedItem(saved.storage, nameOf(saved));

const optionsOf = (saved: MushafSaved): PersistOptions<BookState, SavedBook> => ({
  name: nameOf(saved),
  version: VERSION,
  storage: savedStorage(saved.storage, savedBookValue),
  partialize,
  merge,
});

/**
 * The book state of one viewer. A leader's is kept per room (`saved`), so a reload or a rejoin
 * comes back with its book, page, rings and notes and pushes them to the room again; nobody
 * else's is, since only a leader's book is the room's truth.
 */
export const bookState = (me: BookSender, saved?: MushafSaved): SavedState<BookState> =>
  saved && isLeader(me.role)
    ? persistedState(initialBookState, optionsOf(saved))
    : unsavedState(initialBookState);
