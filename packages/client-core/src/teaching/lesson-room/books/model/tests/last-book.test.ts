import type { BookMessageOf } from '@ab/shared';
import { describe, expect, it } from 'vitest';
import {
  aBookState,
  BOOK_ID,
  MARK_ID,
  OTHER_BOOK_ID,
  TEACHER,
  VERSION,
} from '../../testing/book-state.builder';
import { bookSyncMessages, reduceBook } from '..';

const book = { id: BOOK_ID, version: VERSION };
const LAST = { book, page: 14 };
const sync = (b: string | null): BookMessageOf<'sync'> => ({
  t: 'sync',
  first: true,
  b,
  v: b === null ? null : VERSION,
  p: 3,
  st: false,
  m: [],
  hb: [],
});
const on14 = () => aBookState().opened(14).marked({ id: MARK_ID, p: 14, x: 0.5, y: 0.5 }).build();

describe('the last book: where a hidden book comes back (docs/82 §4)', () => {
  it('closing a book remembers it with its page, and keeps its marks', () => {
    const closed = reduceBook(on14(), { msg: { t: 'close' }, from: TEACHER });
    expect(closed).toMatchObject({ book: null, last: LAST });
    expect(Object.keys(closed.marks)).toEqual([MARK_ID]);
  });

  it('a sync that says «no book» remembers the book that was open', () => {
    const closed = reduceBook(on14(), { msg: sync(null), from: TEACHER });
    expect(closed).toMatchObject({ book: null, last: LAST });
  });

  it('a second close, or a second sync without a book, keeps the memory', () => {
    const closed = reduceBook(on14(), { msg: { t: 'close' }, from: TEACHER });
    expect(reduceBook(closed, { msg: { t: 'close' }, from: TEACHER })).toBe(closed);
    expect(reduceBook(closed, { msg: sync(null), from: TEACHER }).last).toEqual(LAST);
  });

  it('another book on the stage, by an open or a sync, remembers the one that left it', () => {
    const open = { t: 'open', b: OTHER_BOOK_ID, v: VERSION, p: 1 } as const;
    [open, sync(OTHER_BOOK_ID)].forEach((msg) => {
      const next = reduceBook(on14(), { msg, from: TEACHER });
      expect([next.book?.id, next.last]).toEqual([OTHER_BOOK_ID, LAST]);
    });
  });

  it('a sync or an open of the same book is no close', () => {
    const open = { t: 'open', b: BOOK_ID, v: VERSION, p: 3 } as const;
    [open, sync(BOOK_ID)].forEach((msg) => {
      const next = reduceBook(on14(), { msg, from: TEACHER });
      expect([next.page, next.last]).toEqual([3, null]);
    });
  });

  it('a sync that says the open book is a typed one opens it as typed', () => {
    const open = aBookState().opened(3).build();
    const next = reduceBook(open, { msg: { ...sync(BOOK_ID), k: 'text' }, from: TEACHER });
    expect(next.book).toEqual({ ...book, typed: true });
    expect(reduceBook(open, { msg: sync(BOOK_ID), from: TEACHER })).toBe(open);
  });

  it('a typed book is remembered as typed', () => {
    const typed = aBookState().typedOpened(2).build();
    const closed = reduceBook(typed, { msg: { t: 'close' }, from: TEACHER });
    expect(closed.last).toEqual({ book: { ...book, typed: true }, page: 2 });
  });

  it('is never sent: no sync names it', () => {
    const closed = reduceBook(on14(), { msg: { t: 'close' }, from: TEACHER });
    expect(JSON.stringify(bookSyncMessages(closed))).not.toContain('last');
    expect(bookSyncMessages(closed)).toEqual([{ ...sync(null), p: 14 }]);
  });
});
