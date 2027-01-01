import { describe, expect, it } from 'vitest';
import {
  aBookState,
  BOOK_ID,
  GUARDIAN,
  MARK_ID,
  STUDENT,
  TEACHER,
  VERSION,
} from '../../testing/book-state.builder';
import { reduceBook } from '../book-reducer';

const wmark = (over: object = {}) =>
  ({ t: 'wmark', id: MARK_ID, p: 2, n: 12, h: 1, w: 3, k: 'mistake', ...over }) as const;

describe('typed book word marks (docs/74 Phase 2)', () => {
  it('a typed open says so, a PDF open does not', () => {
    const typed = reduceBook(aBookState().build(), {
      msg: { t: 'open', b: BOOK_ID, v: VERSION, p: 1, k: 'text' },
      from: TEACHER,
    });
    expect(typed.book).toEqual({ id: BOOK_ID, version: VERSION, typed: true });
    const pdf = reduceBook(aBookState().build(), {
      msg: { t: 'open', b: BOOK_ID, v: VERSION, p: 1 },
      from: TEACHER,
    });
    expect(pdf.book).toEqual({ id: BOOK_ID, version: VERSION });
  });

  it('a word mark goes on the open typed book, with or without a letter', () => {
    const state = aBookState().typedOpened(2).build();
    const word = reduceBook(state, { msg: wmark(), from: TEACHER });
    expect(word.words[MARK_ID]).toEqual({
      b: BOOK_ID,
      v: VERSION,
      p: 2,
      n: 12,
      h: 1,
      w: 3,
      l: null,
      k: 'mistake',
    });
    const letter = reduceBook(state, { msg: wmark({ l: 2 }), from: TEACHER });
    expect(letter.words[MARK_ID]?.l).toBe(2);
  });

  it('nothing changes with no book, on a PDF book, or for the same mark again', () => {
    expect(reduceBook(aBookState().build(), { msg: wmark(), from: TEACHER }).words).toEqual({});
    const pdf = aBookState().opened(2).build();
    expect(reduceBook(pdf, { msg: wmark(), from: TEACHER })).toBe(pdf);
    const once = reduceBook(aBookState().typedOpened(2).build(), { msg: wmark(), from: TEACHER });
    expect(reduceBook(once, { msg: wmark(), from: TEACHER })).toBe(once);
  });

  it('unmark removes a word mark and its note', () => {
    const state = aBookState()
      .typedOpened(2)
      .worded({ id: MARK_ID, p: 2, n: 1 })
      .noted(MARK_ID, 'أظهر')
      .build();
    const next = reduceBook(state, { msg: { t: 'unmark', id: MARK_ID }, from: TEACHER });
    expect([next.words, next.notes]).toEqual([{}, {}]);
  });

  it('a student marks a word only when allowed; a guardian never sends', () => {
    const closed = aBookState().typedOpened(2).build();
    expect(reduceBook(closed, { msg: wmark(), from: STUDENT })).toBe(closed);
    const open = aBookState().typedOpened(2).studentsAllowed().build();
    expect(reduceBook(open, { msg: wmark(), from: STUDENT }).words[MARK_ID]).toBeDefined();
    expect(reduceBook(closed, { msg: wmark(), from: GUARDIAN })).toBe(closed);
  });
});

describe('a typed book takes no spot marks (docs/74 Phase 2)', () => {
  it('drops a ring or a band an older client sends while a typed book is open', () => {
    const state = aBookState().typedOpened(2).build();
    const ring = { t: 'mark', id: MARK_ID, p: 2, x: 0.5, y: 0.5, k: 'mistake' } as const;
    const band = {
      t: 'hl',
      id: MARK_ID,
      p: 2,
      x: 0.1,
      y: 0.1,
      w: 0.5,
      h: 0.05,
      c: 'yellow',
    } as const;
    expect(reduceBook(state, { msg: ring, from: TEACHER })).toBe(state);
    expect(reduceBook(state, { msg: band, from: TEACHER })).toBe(state);
  });
});
