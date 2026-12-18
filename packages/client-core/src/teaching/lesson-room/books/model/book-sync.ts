import { BOOK_SYNC_MAX_BYTES, type BookMessageOf } from '@ab/shared';
import { studentPointersOff } from './book-handlers';
import { onOpenBook } from './book-state';
import type { BookMark, BookState, OpenBook } from './book.types';

type Sync = BookMessageOf<'sync'>;
type SyncMark = Sync['m'][number];

const sameMark = (a: BookMark, b: BookMark | undefined): boolean =>
  b !== undefined && (['b', 'v', 'p', 'x', 'y', 'k'] as const).every((f) => a[f] === b[f]);

/** Same rings: lets a merge keep the old record and its selectors quiet. */
function sameMarks(next: Record<string, BookMark>, old: BookState['marks']): boolean {
  const entries = Object.entries(next);
  return (
    entries.length === Object.keys(old).length && entries.every(([id, m]) => sameMark(m, old[id]))
  );
}

const bookOf = (msg: Sync): OpenBook | null =>
  msg.b !== null && msg.v !== null ? { id: msg.b, version: msg.v } : null;

const sameBook = (a: OpenBook | null, b: OpenBook | null): boolean =>
  a?.id === b?.id && a?.version === b?.version;

/** The first chunk replaces the synced book's rings; rings of other books stay for the report. */
function mergedMarks(state: BookState, msg: Sync, book: OpenBook | null): BookState['marks'] {
  const replaced = msg.first && book !== null;
  const kept = Object.entries(state.marks).filter(([, m]) => !replaced || m.b !== book.id);
  const added =
    book === null
      ? []
      : msg.m.map(([id, p, x, y, k]): [string, BookMark] => [
          id,
          { b: book.id, v: book.version, p, x, y, k },
        ]);
  const next: Record<string, BookMark> = Object.fromEntries([...kept, ...added]);
  return sameMarks(next, state.marks) ? state.marks : next;
}

/** One chunk of a leader's answer: the book, page and permission come with every chunk. */
export function mergeBookSync(state: BookState, msg: Sync): BookState {
  const book = bookOf(msg);
  const marks = mergedMarks(state, msg, book);
  const same =
    sameBook(state.book, book) &&
    state.page === msg.p &&
    state.studentPerm === msg.st &&
    marks === state.marks;
  const next = same ? state : { ...state, book, page: msg.p, studentPerm: msg.st, marks };
  return next.studentPerm ? next : studentPointersOff(next);
}

// ASCII only, so the JSON length is the byte length; +1 for the comma before an item.
const bytesOf = (value: unknown): number => JSON.stringify(value).length + 1;

function chunked(marks: SyncMark[], room: number): SyncMark[][] {
  const chunks: SyncMark[][] = [[]];
  let used = 0;
  marks.forEach((mark) => {
    const size = bytesOf(mark);
    const full = used + size > room && used > 0;
    if (full) chunks.push([]);
    used = (full ? 0 : used) + size;
    chunks.at(-1)?.push(mark);
  });
  return chunks;
}

/** The open book's page as `sync` chunks of at most `maxBytes` each, rings in id order. */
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
  };
  const marks = Object.entries(state.marks)
    .filter(([, m]) => onOpenBook(state, m))
    .toSorted(([a], [b]) => a.localeCompare(b))
    .map(([id, m]): SyncMark => [id, m.p, m.x, m.y, m.k]);
  const room = maxBytes - JSON.stringify(head).length;
  return chunked(marks, room).map((m, i) => ({ ...head, first: i === 0, m }));
}
