import type { BookMessage } from '@ab/shared';
import { describe, expect, it } from 'vitest';
import { BOOK_ID, MARK_ID, TEACHER, VERSION } from '../../testing/book-state.builder';
import { createBookStore } from '../book-store';

const book = { id: BOOK_ID, version: VERSION };

function leader() {
  const store = createBookStore(TEACHER, () => MARK_ID);
  const sent: BookMessage[] = [];
  store.onSend((msg) => sent.push(msg));
  return { store, sent };
}

describe('book store: the teacher', () => {
  it('opens, turns and closes for everyone', () => {
    const { store, sent } = leader();
    store.open(book, 3);
    store.goto(4);
    store.close();
    expect(sent).toEqual([
      { t: 'open', b: BOOK_ID, v: VERSION, p: 3 },
      { t: 'goto', p: 4 },
      { t: 'close' },
    ]);
    expect(store.state.getState().book).toBeNull();
  });

  it('never turns before the first page', () => {
    const { store } = leader();
    store.open(book, 1);
    store.goto(0);
    store.prev();
    expect(store.state.getState().page).toBe(1);
    store.next();
    store.next();
    store.prev();
    expect(store.state.getState().page).toBe(2);
  });

  it('puts a ring and answers its id, then erases the nearest one', () => {
    const { store, sent } = leader();
    store.open(book, 2);
    expect(store.mark({ p: 2, x: 0.5, y: 0.5, k: 'note' })).toBe(MARK_ID);
    store.erase({ x: 0.51, y: 0.5 }, { w: 1000, h: 1000 });
    expect(store.state.getState().marks).toEqual({});
    expect(sent.slice(1)).toEqual([
      { t: 'mark', id: MARK_ID, p: 2, x: 0.5, y: 0.5, k: 'note' },
      { t: 'unmark', id: MARK_ID },
    ]);
  });

  it('an eraser tap far from every ring sends nothing', () => {
    const { store, sent } = leader();
    store.open(book, 2);
    store.mark({ p: 2, x: 0.1, y: 0.1, k: 'mistake' });
    store.erase({ x: 0.9, y: 0.9 }, { w: 1000, h: 1000 });
    expect(sent.map((m) => m.t)).toEqual(['open', 'mark']);
  });

  it("a leader's unmark goes out even when its own page lost the ring", () => {
    const { store, sent } = leader();
    store.unmark(MARK_ID);
    expect(sent).toEqual([{ t: 'unmark', id: MARK_ID }]);
  });

  it('keeps a trimmed one-line note of at most 80 characters, never sent', () => {
    const { store, sent } = leader();
    store.open(book, 1);
    store.mark({ p: 1, x: 0.5, y: 0.5, k: 'note' });
    store.setNote(MARK_ID, `  ${'م'.repeat(90)}  `);
    expect(store.state.getState().notes[MARK_ID]).toHaveLength(80);
    store.setNote(MARK_ID, '   ');
    expect(store.state.getState().notes).toEqual({});
    expect(sent.map((m) => m.t)).toEqual(['open', 'mark']);
  });

  it('a note needs its ring', () => {
    const { store } = leader();
    store.setNote(MARK_ID, 'مد');
    expect(store.state.getState().notes).toEqual({});
  });

  it('lets students point and mark, and points itself', () => {
    const { store, sent } = leader();
    store.open(book, 1);
    store.setStudentPerm(true);
    store.point({ p: 1, x: 0.3, y: 0.3 });
    expect(sent.slice(1)).toEqual([
      { t: 'perm', student: true },
      { t: 'point', p: 1, x: 0.3, y: 0.3 },
    ]);
  });

  it('runs a connect at once: nothing to read back', () => {
    const { store } = leader();
    let ran = 0;
    store.whenReady(() => (ran += 1))();
    expect(ran).toBe(1);
  });
});
