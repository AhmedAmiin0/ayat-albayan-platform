import { describe, expect, it } from 'vitest';
import {
  aBookState,
  ADMIN,
  BOOK_ID,
  MARK_ID,
  OTHER_BOOK_ID,
  TEACHER,
  VERSION,
} from '../../testing/book-state.builder';
import { reduceBook } from '../book-reducer';

const from = TEACHER;
const open = { t: 'open', b: BOOK_ID, v: VERSION, p: 4 } as const;

describe('book reducer: what a leader sends', () => {
  it('opens a book on a page and closes it, dropping pointers', () => {
    const opened = reduceBook(aBookState().build(), { msg: open, from });
    expect(opened).toMatchObject({ book: { id: BOOK_ID, version: VERSION }, page: 4 });
    const pointed = aBookState(opened).pointed('s', { p: 4, x: 0.1, y: 0.2 }).build();
    const closed = reduceBook(pointed, { msg: { t: 'close' }, from });
    expect(closed).toMatchObject({ book: null, pointers: {} });
  });

  it('keeps the very same state for a repeated open, close or goto', () => {
    const opened = reduceBook(aBookState().build(), { msg: open, from });
    expect(reduceBook(opened, { msg: open, from })).toBe(opened);
    expect(reduceBook(opened, { msg: { t: 'goto', p: 4 }, from })).toBe(opened);
    const closed = aBookState().build();
    expect(reduceBook(closed, { msg: { t: 'close' }, from })).toBe(closed);
  });

  it('turns the page only while a book is open', () => {
    const closed = aBookState().build();
    expect(reduceBook(closed, { msg: { t: 'goto', p: 9 }, from })).toBe(closed);
    const opened = aBookState().opened(2).build();
    expect(reduceBook(opened, { msg: { t: 'goto', p: 9 }, from: ADMIN }).page).toBe(9);
  });

  it('switching to another book keeps the old marks for the report', () => {
    const marked = aBookState().opened(2).marked({ id: MARK_ID, p: 2, x: 0.5, y: 0.5 }).build();
    const msg = { t: 'open', b: OTHER_BOOK_ID, v: VERSION, p: 1 } as const;
    const other = reduceBook(marked, { msg, from });
    expect(other.book?.id).toBe(OTHER_BOOK_ID);
    expect(other.marks[MARK_ID]?.b).toBe(BOOK_ID);
  });

  it('places a ring on the open book and page, and removes it with its note', () => {
    const opened = aBookState().opened(3).build();
    const mark = { t: 'mark', id: MARK_ID, p: 3, x: 0.25, y: 0.75, k: 'tajweed' } as const;
    const marked = reduceBook(opened, { msg: mark, from });
    expect(marked.marks[MARK_ID]).toEqual({
      b: BOOK_ID,
      v: VERSION,
      p: 3,
      x: 0.25,
      y: 0.75,
      k: 'tajweed',
    });
    expect(reduceBook(marked, { msg: mark, from })).toBe(marked);
    const noted = aBookState(marked).noted(MARK_ID, 'مد').build();
    const gone = reduceBook(noted, { msg: { t: 'unmark', id: MARK_ID }, from });
    expect(gone.marks).toEqual({});
    expect(gone.notes).toEqual({});
    expect(reduceBook(gone, { msg: { t: 'unmark', id: MARK_ID }, from })).toBe(gone);
  });

  it('ignores a mark or a pointer while no book is open', () => {
    const closed = aBookState().build();
    const mark = { t: 'mark', id: MARK_ID, p: 1, x: 0.5, y: 0.5, k: 'note' } as const;
    expect(reduceBook(closed, { msg: mark, from })).toBe(closed);
    expect(reduceBook(closed, { msg: { t: 'point', p: 1, x: 0.5, y: 0.5 }, from })).toBe(closed);
  });

  it("keeps one pointer per sender, marked as the teacher's when a leader points", () => {
    const opened = aBookState().opened(1).build();
    const once = reduceBook(opened, { msg: { t: 'point', p: 1, x: 0.5, y: 0.5 }, from });
    expect(once.pointers).toEqual({ [TEACHER.identity]: { p: 1, x: 0.5, y: 0.5, lead: true } });
    expect(reduceBook(once, { msg: { t: 'point', p: 1, x: 0.5, y: 0.5 }, from })).toBe(once);
  });
});
