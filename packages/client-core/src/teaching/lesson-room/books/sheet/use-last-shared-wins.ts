import { useEffect } from 'react';
import type { MushafStore } from '../../mushaf';
import type { BookStore } from '../store';

/**
 * A phone from before the one button shares the mushaf and leaves an open book as it is, so every
 * page would keep showing the book: a leader here closes it for everyone (docs/82 §4). Leaders
 * that close the book themselves first leave nothing to do; for anyone else the close is refused.
 */
export function useLastSharedWins(books: BookStore, mushaf: MushafStore): void {
  useEffect(() => mushaf.onShared(() => books.close()), [books, mushaf]);
}
