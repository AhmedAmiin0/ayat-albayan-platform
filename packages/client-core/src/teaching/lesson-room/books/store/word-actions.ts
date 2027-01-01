import type { BookMessageOf, WordLocator } from '@ab/shared';
import type { BookState, BookWord } from '../model';
import { onOpenBook } from '../model/book-state';
import type { WordAt } from './book-store.types';

/** The marks on a word of the page on screen, each with its id, oldest first. */
export const marksOnWord = (s: BookState, at: WordLocator): [string, BookWord][] =>
  Object.entries(s.words).filter(
    ([, m]) => m.p === s.page && m.n === at.n && m.h === at.h && m.w === at.w && onOpenBook(s, m),
  );

/** The newest mark on a word of the page on screen; null when it has none. */
export const newestOnWord = (s: BookState, at: WordLocator): string | null =>
  marksOnWord(s, at).at(-1)?.[0] ?? null;

/** The message marking `at` on the page on screen; a whole word carries no letter index. */
export const wordMessage = (id: string, at: WordAt & { p: number }): BookMessageOf<'wmark'> => ({
  t: 'wmark',
  id,
  p: at.p,
  n: at.n,
  h: at.h,
  w: at.w,
  ...(at.l !== undefined && { l: at.l }),
  k: at.k,
});
