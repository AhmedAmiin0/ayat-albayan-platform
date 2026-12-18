import type { BookMessage } from '@ab/shared';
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
import { mayApplyBook } from '../book-permissions';
import { reduceBook } from '../book-reducer';

const LEADER_ONLY: BookMessage[] = [
  { t: 'open', b: BOOK_ID, v: VERSION, p: 2 },
  { t: 'close' },
  { t: 'goto', p: 7 },
  { t: 'perm', student: true },
  { t: 'sync', first: true, b: null, v: null, p: 1, st: true, m: [], hb: [] },
];
const mark: BookMessage = { t: 'mark', id: MARK_ID, p: 1, x: 0.5, y: 0.5, k: 'mistake' };
const point: BookMessage = { t: 'point', p: 1, x: 0.5, y: 0.5 };

describe('book permissions', () => {
  it.each(LEADER_ONLY)('drops %j from a student even while allowed', (msg) => {
    const state = aBookState().opened(1).studentsAllowed().build();
    expect(reduceBook(state, { msg, from: STUDENT })).toBe(state);
  });

  it.each([mark, point])('lets a student send %j only while allowed', (msg) => {
    const refused = aBookState().opened(1).build();
    expect(reduceBook(refused, { msg, from: STUDENT })).toBe(refused);
    const allowed = aBookState().opened(1).studentsAllowed().build();
    expect(reduceBook(allowed, { msg, from: STUDENT })).not.toBe(allowed);
  });

  it.each([mark, point])('lets a guardian login send %j only while allowed (docs/78)', (msg) => {
    const refused = aBookState().opened(1).build();
    expect(reduceBook(refused, { msg, from: GUARDIAN })).toBe(refused);
    const allowed = aBookState().opened(1).studentsAllowed().build();
    expect(reduceBook(allowed, { msg, from: GUARDIAN })).not.toBe(allowed);
  });

  it('never applies anything sales or an unknown sender sends, nor a leader message', () => {
    const state = aBookState().opened(1).studentsAllowed().build();
    const nobody = { identity: 'x', role: null };
    const sales = { identity: 'sales-1', role: 'sales' as const };
    [mark, point].forEach((msg) => {
      expect(reduceBook(state, { msg, from: sales })).toBe(state);
      expect(reduceBook(state, { msg, from: nobody })).toBe(state);
    });
    LEADER_ONLY.forEach((msg) => expect(reduceBook(state, { msg, from: GUARDIAN })).toBe(state));
  });

  it('lets anyone ask for the page, which changes nothing', () => {
    const state = aBookState().build();
    expect(mayApplyBook('sync-request', 'guardian', state)).toBe(true);
    expect(reduceBook(state, { msg: { t: 'sync-request' }, from: GUARDIAN })).toBe(state);
  });

  it("taking the permission back drops the students' pointers, not the teacher's", () => {
    const state = aBookState()
      .opened(1)
      .studentsAllowed()
      .pointed(STUDENT.identity, { p: 1, x: 0.1, y: 0.1 })
      .pointed(TEACHER.identity, { p: 1, x: 0.2, y: 0.2, lead: true })
      .build();
    const off = reduceBook(state, { msg: { t: 'perm', student: false }, from: TEACHER });
    expect(Object.keys(off.pointers)).toEqual([TEACHER.identity]);
    expect(reduceBook(off, { msg: { t: 'perm', student: false }, from: TEACHER })).toBe(off);
  });

  const STUDENT_TOOLS = ['hl', 'unhl', 'mark', 'unmark', 'point'] as const;
  it.each(STUDENT_TOOLS)('%s: leaders always, the family side only while allowed', (type) => {
    const off = aBookState().build();
    const on = aBookState().studentsAllowed().build();
    (['teacher', 'admin'] as const).forEach((r) => expect(mayApplyBook(type, r, off)).toBe(true));
    (['guest', 'guardian'] as const).forEach((r) => {
      expect(mayApplyBook(type, r, off)).toBe(false);
      expect(mayApplyBook(type, r, on)).toBe(true);
    });
    expect(mayApplyBook(type, 'sales', on)).toBe(false);
    expect(mayApplyBook(type, null, on)).toBe(false);
  });
});
