import { BOOK_SYNC_MAX_BYTES, type BookMessageOf } from '@ab/shared';
import { describe, expect, it } from 'vitest';
import {
  aBookState,
  BOOK_ID,
  MARK_ID,
  OTHER_BOOK_ID,
  OTHER_MARK_ID,
  STUDENT,
  TEACHER,
  VERSION,
} from '../../testing/book-state.builder';
import { reduceBook } from '../book-reducer';
import { bookSyncMessages } from '../book-sync';

type Sync = BookMessageOf<'sync'>;
const sync = (patch: Partial<Sync>): Sync => ({
  t: 'sync',
  first: true,
  b: BOOK_ID,
  v: VERSION,
  p: 3,
  st: false,
  m: [],
  hb: [],
  ...patch,
});
const from = TEACHER;
const uuid = (n: number) => `00000000-0000-4000-8000-${n.toString().padStart(12, '0')}`;

describe('book sync merge', () => {
  it("a first chunk replaces the open book's marks and sets the page and permission", () => {
    const state = aBookState()
      .opened(1)
      .marked({ id: OTHER_MARK_ID, p: 1, x: 0.1, y: 0.1 })
      .build();
    const msg = sync({ st: true, m: [[MARK_ID, 3, 0.5, 0.5, 'note']] });
    const next = reduceBook(state, { msg, from });
    expect(next).toMatchObject({ book: { id: BOOK_ID }, page: 3, studentPerm: true });
    expect(Object.keys(next.marks)).toEqual([MARK_ID]);
  });

  it('a later chunk adds to the marks', () => {
    const first = reduceBook(aBookState().build(), {
      msg: sync({ m: [[MARK_ID, 3, 0.5, 0.5, 'note']] }),
      from,
    });
    const msg = sync({ first: false, m: [[OTHER_MARK_ID, 3, 0.2, 0.2, 'mistake']] });
    expect(Object.keys(reduceBook(first, { msg, from }).marks)).toHaveLength(2);
  });

  it('keeps marks of another book and returns the same state for a repeated sync', () => {
    const state = aBookState()
      .opened(1, OTHER_BOOK_ID)
      .marked({ id: OTHER_MARK_ID, p: 1, x: 0.1, y: 0.1 })
      .build();
    const once = reduceBook(state, { msg: sync({ m: [[MARK_ID, 3, 0.5, 0.5, 'note']] }), from });
    expect(once.marks[OTHER_MARK_ID]?.b).toBe(OTHER_BOOK_ID);
    expect(reduceBook(once, { msg: sync({ m: [[MARK_ID, 3, 0.5, 0.5, 'note']] }), from })).toBe(
      once,
    );
  });

  it("a sync with no book closes it, and one without permission drops students' pointers", () => {
    const state = aBookState()
      .opened(2)
      .studentsAllowed()
      .pointed(STUDENT.identity, { p: 2, x: 0, y: 0 })
      .build();
    const next = reduceBook(state, { msg: sync({ b: null, v: null, st: false }), from });
    expect(next.book).toBeNull();
    expect(next.pointers).toEqual({});
  });

  it("packs the open book's marks into chunks under the budget, the first replacing", () => {
    let state = aBookState().opened(5).studentsAllowed();
    for (let i = 0; i < 400; i += 1)
      state = state.marked({ id: uuid(i), p: 5, x: 0.1234, y: 0.5678 });
    const chunks = bookSyncMessages(state.opened(5, OTHER_BOOK_ID).opened(5).build());
    expect(chunks.length).toBeGreaterThan(1);
    expect(chunks.map((c) => c.first)).toEqual(chunks.map((_, i) => i === 0));
    chunks.forEach((c) =>
      expect(JSON.stringify(c).length).toBeLessThanOrEqual(BOOK_SYNC_MAX_BYTES),
    );
    expect(chunks.flatMap((c) => c.m)).toHaveLength(400);
    expect(chunks[0]).toMatchObject({ b: BOOK_ID, v: VERSION, p: 5, st: true });
  });

  it("sends one empty first chunk for a closed book, and leaves other books' marks out", () => {
    expect(bookSyncMessages(aBookState().build())).toEqual([sync({ b: null, v: null, p: 1 })]);
    const other = aBookState().opened(1, OTHER_BOOK_ID).marked({ id: MARK_ID, p: 1, x: 0, y: 0 });
    expect(bookSyncMessages(other.opened(1).build())[0]?.m).toEqual([]);
  });
});
