import { BOOK_SYNC_MAX_BYTES, type BookMessageOf } from '@ab/shared';
import { openedBook, studentPointersOff } from './book-handlers';
import type { BookState, OpenBook } from './book.types';
import { mergedBands, mergedMarks, mergedWords } from './sync-merge';
import { syncChunks } from './sync-chunks';

type Sync = BookMessageOf<'sync'>;

const bookOf = (msg: Sync): OpenBook | null =>
  msg.b !== null && msg.v !== null ? openedBook({ b: msg.b, v: msg.v, k: msg.k }) : null;

const sameBook = (a: OpenBook | null, b: OpenBook | null): boolean =>
  a?.id === b?.id && a?.version === b?.version && a?.typed === b?.typed;

type Synced = Pick<BookState, 'book' | 'page' | 'studentPerm' | 'marks' | 'bands' | 'words'>;

const unchanged = (state: BookState, next: Synced): boolean =>
  sameBook(state.book, next.book) &&
  state.page === next.page &&
  state.studentPerm === next.studentPerm &&
  next.marks === state.marks &&
  next.bands === state.bands &&
  next.words === state.words;

/** One chunk of a leader's answer: the book, page and permission come with every chunk. */
export function mergeBookSync(state: BookState, msg: Sync): BookState {
  const book = bookOf(msg);
  const synced: Synced = {
    book,
    page: msg.p,
    studentPerm: msg.st,
    marks: mergedMarks(state, msg, book),
    bands: mergedBands(state, msg, book),
    words: mergedWords(state, msg, book),
  };
  const next = unchanged(state, synced) ? state : { ...state, ...synced };
  return next.studentPerm ? next : studentPointersOff(next);
}

/**
 * The open book's page as `sync` chunks of at most `maxBytes` each: rings, bands, then word
 * marks, by id. Only a typed book names its kind, and only a chunk with words carries `wm`, so a
 * PDF book's sync is what clients from before typed books parse (docs/74 Phase 2).
 */
export function bookSyncMessages(state: BookState, maxBytes = BOOK_SYNC_MAX_BYTES): Sync[] {
  const { book } = state;
  const head: Sync = {
    t: 'sync',
    first: false,
    b: book?.id ?? null,
    v: book?.version ?? null,
    p: state.page,
    st: state.studentPerm,
    m: [],
    hb: [],
    ...(book?.typed === true && { k: 'text' as const }),
  };
  const room = maxBytes - JSON.stringify({ ...head, wm: [] }).length;
  return syncChunks(state, room).map((chunk, i) => ({
    ...head,
    first: i === 0,
    m: chunk.m,
    hb: chunk.hb,
    ...(chunk.wm.length > 0 && { wm: chunk.wm }),
  }));
}
