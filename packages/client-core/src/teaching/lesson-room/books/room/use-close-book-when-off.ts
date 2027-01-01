import { useEffect } from 'react';
import { isLeader } from '../../mushaf';
import type { BooksSwitch, RoomBook } from './room-book.types';

type SharedBook = Pick<RoomBook, 'store' | 'live' | 'open'>;

const mustClose = (
  { store, live, open }: SharedBook,
  { enabled, known = true }: BooksSwitch,
): boolean => live && open && isLeader(store.me.role) && known && !enabled;

/**
 * The switch is off (turned off mid-lesson to pull a book, or a reload brought a saved book back):
 * the leader's book controls are gone, so it closes the shared book for everyone.
 */
export function useCloseBookWhenOff(shared: SharedBook, books: BooksSwitch): void {
  const { store } = shared;
  const close = mustClose(shared, books);
  useEffect(() => {
    if (close) store.close();
  }, [close, store]);
}
