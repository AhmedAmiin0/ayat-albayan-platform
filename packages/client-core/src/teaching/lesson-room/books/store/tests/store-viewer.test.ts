import type { BookMessage } from '@ab/shared';
import { describe, expect, it } from 'vitest';
import {
  BOOK_ID,
  GUARDIAN,
  MARK_ID,
  STUDENT,
  TEACHER,
  VERSION,
} from '../../testing/book-state.builder';
import { createBookStore } from '../book-store';

const open: BookMessage = { t: 'open', b: BOOK_ID, v: VERSION, p: 2 };

function viewer(who = STUDENT) {
  const store = createBookStore(who, () => MARK_ID);
  const sent: BookMessage[] = [];
  store.onSend((msg) => sent.push(msg));
  store.receive(open, TEACHER);
  return { store, sent };
}

describe('book store: a student and a guardian', () => {
  it("follows the teacher's page and cannot turn it", () => {
    const { store, sent } = viewer();
    store.goto(5);
    store.receive({ t: 'goto', p: 3 }, TEACHER);
    expect(store.state.getState().page).toBe(3);
    expect(sent).toEqual([]);
  });

  it('a student marks nothing until allowed, then marks and points', () => {
    const { store, sent } = viewer();
    expect(store.mark({ p: 2, x: 0.5, y: 0.5, k: 'mistake' })).toBeNull();
    store.receive({ t: 'perm', student: true }, TEACHER);
    expect(store.mark({ p: 2, x: 0.5, y: 0.5, k: 'mistake' })).toBe(MARK_ID);
    store.point({ p: 2, x: 0.4, y: 0.4 });
    expect(sent.map((m) => m.t)).toEqual(['mark', 'point']);
  });

  it('a guardian only watches', () => {
    const { store, sent } = viewer(GUARDIAN);
    store.receive({ t: 'perm', student: true }, TEACHER);
    store.mark({ p: 2, x: 0.5, y: 0.5, k: 'mistake' });
    store.point({ p: 2, x: 0.5, y: 0.5 });
    store.close();
    expect(sent).toEqual([]);
    expect(store.state.getState().book?.id).toBe(BOOK_ID);
  });

  it("drops a leaver's pointer", () => {
    const { store } = viewer();
    store.receive({ t: 'point', p: 2, x: 0.1, y: 0.1 }, TEACHER);
    store.forget(TEACHER.identity);
    expect(store.state.getState().pointers).toEqual({});
  });
});
