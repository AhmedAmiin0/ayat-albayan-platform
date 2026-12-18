import type { BookMessage } from '@ab/shared';
import { describe, expect, it } from 'vitest';
import {
  aBookState,
  BOOK_ID,
  MARK_ID,
  OTHER_MARK_ID,
  STUDENT,
  TEACHER,
  VERSION,
} from '../../testing/book-state.builder';
import { reduceBook } from '../book-reducer';

const hl: BookMessage = { t: 'hl', id: MARK_ID, p: 2, x: 0.1, y: 0.2, w: 0.5, h: 0.04, c: 'pink' };
const from = TEACHER;

describe('book reducer: highlighter bands', () => {
  it('adds a band on the open book, and the same band again changes nothing', () => {
    const next = reduceBook(aBookState().opened(2).build(), { msg: hl, from });
    expect(next.bands[MARK_ID]).toEqual({
      b: BOOK_ID,
      v: VERSION,
      p: 2,
      x: 0.1,
      y: 0.2,
      w: 0.5,
      h: 0.04,
      c: 'pink',
    });
    expect(reduceBook(next, { msg: hl, from })).toBe(next);
  });

  it('puts no band when no book is open', () => {
    const closed = aBookState().build();
    expect(reduceBook(closed, { msg: hl, from })).toBe(closed);
  });

  it('removes a band, and an unknown id changes nothing', () => {
    const state = aBookState().opened(2).banded({ id: MARK_ID, p: 2, x: 0, y: 0, w: 0.3, h: 0.04 });
    const next = reduceBook(state.build(), { msg: { t: 'unhl', id: MARK_ID }, from });
    expect(next.bands).toEqual({});
    expect(reduceBook(next, { msg: { t: 'unhl', id: OTHER_MARK_ID }, from })).toBe(next);
  });

  it('takes a student band only while allowed, and keeps it when the permission goes', () => {
    const refused = aBookState().opened(2).build();
    expect(reduceBook(refused, { msg: hl, from: STUDENT })).toBe(refused);
    const allowed = aBookState().opened(2).studentsAllowed().build();
    const banded = reduceBook(allowed, { msg: hl, from: STUDENT });
    const off = reduceBook(banded, { msg: { t: 'perm', student: false }, from });
    expect(Object.keys(off.bands)).toEqual([MARK_ID]);
  });
});
