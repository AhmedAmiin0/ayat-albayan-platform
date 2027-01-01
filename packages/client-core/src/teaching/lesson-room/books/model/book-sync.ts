import { BOOK_SYNC_MAX_BYTES, type BookMessageOf, type BookMessageType } from '@ab/shared';
import { isLeader } from '../../mushaf';
import { openedBook, studentPointersOff } from './book-handlers';
import { lastAfter, sameBook } from './book-state';
import type { BookInput, BookState, OpenBook } from './book.types';
import { mergedBands, mergedMarks, mergedWords, syncChunks } from './sync';

type Sync = BookMessageOf<'sync'>;

const bookOf = (msg: Sync): OpenBook | null =>
  msg.b !== null && msg.v !== null ? openedBook({ b: msg.b, v: msg.v, k: msg.k }) : null;

type Synced = Pick<
  BookState,
  'book' | 'last' | 'page' | 'studentPerm' | 'marks' | 'bands' | 'words'
>;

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
    last: lastAfter(state, book),
    page: msg.p,
    studentPerm: msg.st,
    marks: mergedMarks(state, msg, book),
    bands: mergedBands(state, msg, book),
    words: mergedWords(state, msg, book),
  };
  const next = unchanged(state, synced) ? state : { ...state, ...synced };
  return next.studentPerm ? next : studentPointersOff(next);
}

const ON_PAGE: ReadonlySet<BookMessageType> = new Set([
  'goto',
  'mark',
  'unmark',
  'wmark',
  'hl',
  'unhl',
]);

/** A leader's live message for a book this viewer does not have open (its `open` was lost). */
export const lacksBook = (state: BookState, { msg, from }: BookInput): boolean =>
  state.book === null && isLeader(from.role) && ON_PAGE.has(msg.t);

const typedKind = (book: OpenBook | null) => (book?.typed === true ? { k: 'text' as const } : {});

/** What every chunk repeats: the book, its kind when typed, the page and the permission. */
const syncHead = ({ book, page, studentPerm }: BookState): Sync => ({
  t: 'sync',
  first: false,
  b: book?.id ?? null,
  v: book?.version ?? null,
  p: page,
  st: studentPerm,
  m: [],
  hb: [],
  ...typedKind(book),
});

/**
 * The open book's page as `sync` chunks of at most `maxBytes` each: rings, bands, then word
 * marks, by id. Only a typed book names its kind, and only a chunk with words carries `wm`, so a
 * PDF book's sync is what clients from before typed books parse (docs/74 Phase 2).
 */
export function bookSyncMessages(state: BookState, maxBytes = BOOK_SYNC_MAX_BYTES): Sync[] {
  const head = syncHead(state);
  const room = maxBytes - JSON.stringify({ ...head, wm: [] }).length;
  return syncChunks(state, room).map((chunk, i) => ({
    ...head,
    first: i === 0,
    m: chunk.m,
    hb: chunk.hb,
    ...(chunk.wm.length > 0 && { wm: chunk.wm }),
  }));
}

const hasMarks = ({ m, hb, wm }: Sync): boolean => m.length + hb.length + (wm?.length ?? 0) > 0;

/**
 * What this viewer holds on the open book, for whoever lacks some of it: receivers only add these
 * chunks, since one that is `first` would replace what they marked themselves (docs/82 §4).
 */
export const bookMarkMessages = (state: BookState): Sync[] =>
  bookSyncMessages(state)
    .filter(hasMarks)
    .map((msg) => ({ ...msg, first: false }));
