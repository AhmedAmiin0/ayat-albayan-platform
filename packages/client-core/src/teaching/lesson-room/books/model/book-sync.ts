import { BOOK_SYNC_MAX_BYTES, type BookMessageOf, type BookMessageType } from '@ab/shared';
import { isLeader } from '../../mushaf';
import { studentPointersOff } from './book-handlers';
import { onOpenBook } from './book-state';
import type { BookInput, BookState, OpenBook } from './book.types';
import { mergedBands, mergedMarks } from './sync-merge';

type Sync = BookMessageOf<'sync'>;
type SyncMark = Sync['m'][number];
type SyncBand = Sync['hb'][number];
type Item = { k: 'm'; m: SyncMark; hb?: never } | { k: 'hb'; hb: SyncBand; m?: never };

const bookOf = (msg: Sync): OpenBook | null =>
  msg.b !== null && msg.v !== null ? { id: msg.b, version: msg.v } : null;

const sameBook = (a: OpenBook | null, b: OpenBook | null): boolean =>
  a?.id === b?.id && a?.version === b?.version;

type Synced = Pick<BookState, 'book' | 'page' | 'studentPerm' | 'marks' | 'bands'>;

const unchanged = (state: BookState, next: Synced): boolean =>
  sameBook(state.book, next.book) &&
  state.page === next.page &&
  state.studentPerm === next.studentPerm &&
  next.marks === state.marks &&
  next.bands === state.bands;

/** One chunk of a leader's answer: the book, page and permission come with every chunk. */
export function mergeBookSync(state: BookState, msg: Sync): BookState {
  const book = bookOf(msg);
  const synced: Synced = {
    book,
    page: msg.p,
    studentPerm: msg.st,
    marks: mergedMarks(state, msg, book),
    bands: mergedBands(state, msg, book),
  };
  const next = unchanged(state, synced) ? state : { ...state, ...synced };
  return next.studentPerm ? next : studentPointersOff(next);
}

const ON_PAGE: ReadonlySet<BookMessageType> = new Set(['goto', 'mark', 'unmark', 'hl', 'unhl']);

/** A leader's live message for a book this viewer does not have open (its `open` was lost). */
export const lacksBook = (state: BookState, { msg, from }: BookInput): boolean =>
  state.book === null && isLeader(from.role) && ON_PAGE.has(msg.t);

// ASCII only, so the JSON length is the byte length; +1 for the comma before an item.
const bytesOf = (item: Item): number => JSON.stringify(item.m ?? item.hb).length + 1;

function chunked(items: Item[], room: number): Item[][] {
  const chunks: Item[][] = [[]];
  let used = 0;
  items.forEach((item) => {
    const size = bytesOf(item);
    const full = used + size > room && used > 0;
    if (full) chunks.push([]);
    used = (full ? 0 : used) + size;
    chunks.at(-1)?.push(item);
  });
  return chunks;
}

const byId = <T extends [string, ...unknown[]]>(a: T, b: T): number => a[0].localeCompare(b[0]);

function itemsOf(state: BookState): Item[] {
  const onBook = <T extends { b: string; v: string }>(rec: Readonly<Record<string, T>>) =>
    Object.entries(rec).filter(([, m]) => onOpenBook(state, m));
  const marks = onBook(state.marks).map(([id, m]): SyncMark => [id, m.p, m.x, m.y, m.k]);
  const bands = onBook(state.bands).map(([id, b]): SyncBand => [id, b.p, b.x, b.y, b.w, b.h, b.c]);
  return [
    ...marks.sort(byId).map((m): Item => ({ k: 'm', m })),
    ...bands.sort(byId).map((hb): Item => ({ k: 'hb', hb })),
  ];
}

const marksOf = (chunk: Item[]): SyncMark[] => chunk.flatMap((i) => (i.m ? [i.m] : []));
const bandsOf = (chunk: Item[]): SyncBand[] => chunk.flatMap((i) => (i.hb ? [i.hb] : []));

/** The open book's page as `sync` chunks of at most `maxBytes` each, rings then bands by id. */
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
  };
  const room = maxBytes - JSON.stringify(head).length;
  return chunked(itemsOf(state), room).map((chunk, i) => ({
    ...head,
    first: i === 0,
    m: marksOf(chunk),
    hb: bandsOf(chunk),
  }));
}
