import type { BookMessageOf } from '@ab/shared';
import type { BookWord, BookState } from './book.types';

type Wmark = BookMessageOf<'wmark'>;

const WORD_FIELDS = ['p', 'n', 'h', 'w', 'l', 'k'] as const;

const wordOf = (msg: Wmark, book: { id: string; version: string }): BookWord => ({
  b: book.id,
  v: book.version,
  p: msg.p,
  n: msg.n,
  h: msg.h,
  w: msg.w,
  l: msg.l ?? null,
  k: msg.k,
});

/** A word mark goes on the open typed book only; a PDF page has no words (docs/74 Phase 2). */
export function wmark(state: BookState, msg: Wmark): BookState {
  const { book } = state;
  if (book?.typed !== true) return state;
  const word = wordOf(msg, book);
  const had = state.words[msg.id];
  if (had && WORD_FIELDS.every((f) => had[f] === word[f])) return state;
  return { ...state, words: { ...state.words, [msg.id]: word } };
}
