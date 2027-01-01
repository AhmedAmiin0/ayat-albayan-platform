import type { BookMessage } from '@ab/shared';
import { describe, expect, it } from 'vitest';
import { BOOK_ID, MARK_ID, STUDENT, TEACHER, VERSION } from '../../testing/book-state.builder';
import { createBookStore } from '../book-store';
import { lessonWords, pageWords } from '../book-selectors';

const typed = { id: BOOK_ID, version: VERSION, typed: true as const };

function leader() {
  const store = createBookStore(TEACHER, () => MARK_ID);
  const sent: BookMessage[] = [];
  store.onSend((msg) => sent.push(msg));
  return { store, sent };
}

describe('book store: typed books (docs/74 Phase 2)', () => {
  it('opens a typed book for everyone with its kind', () => {
    const { store, sent } = leader();
    store.open(typed, 2);
    expect(sent).toEqual([{ t: 'open', b: BOOK_ID, v: VERSION, p: 2, k: 'text' }]);
  });

  it('marks a word on the page on screen, a letter when given, and sends it', () => {
    const { store, sent } = leader();
    store.open(typed, 2);
    expect(store.markWord({ n: 12, h: 1, w: 3, k: 'mistake' })).toBe(MARK_ID);
    store.markWord({ n: 12, h: 1, w: 3, l: 1, k: 'tajweed' });
    expect(sent.slice(1)).toEqual([
      { t: 'wmark', id: MARK_ID, p: 2, n: 12, h: 1, w: 3, k: 'mistake' },
      { t: 'wmark', id: MARK_ID, p: 2, n: 12, h: 1, w: 3, l: 1, k: 'tajweed' },
    ]);
  });

  it('a student without permission marks nothing', () => {
    const store = createBookStore(STUDENT, () => MARK_ID);
    store.receive({ t: 'open', b: BOOK_ID, v: VERSION, p: 1, k: 'text' }, TEACHER);
    expect(store.markWord({ n: 1, h: 0, w: 0, k: 'mistake' })).toBeNull();
  });

  it('a word mark takes a note, and the page and the lesson list it', () => {
    const { store } = leader();
    store.open(typed, 2);
    const id = store.markWord({ n: 12, h: 1, w: 3, l: 2, k: 'note' }) ?? '';
    store.setNote(id, 'أظهر النون');
    const s = store.state.getState();
    expect(pageWords(s)).toEqual([{ id, n: 12, h: 1, w: 3, l: 2, k: 'note' }]);
    expect(lessonWords(s)).toEqual([
      { id, b: BOOK_ID, v: VERSION, p: 2, n: 12, h: 1, w: 3, l: 2, k: 'note', note: 'أظهر النون' },
    ]);
    store.goto(3);
    expect(pageWords(store.state.getState())).toEqual([]);
  });

  it('erasing a word takes away its newest mark', () => {
    let n = 0;
    const store = createBookStore(TEACHER, () => `00000000-0000-4000-8000-00000000000${(n += 1)}`);
    store.open(typed, 1);
    store.markWord({ n: 1, h: 0, w: 2, k: 'mistake' });
    store.markWord({ n: 1, h: 0, w: 2, l: 0, k: 'tajweed' });
    store.eraseWord({ n: 1, h: 0, w: 2 });
    expect(Object.keys(store.state.getState().words)).toEqual([
      '00000000-0000-4000-8000-000000000001',
    ]);
  });
});

describe('the word eraser stays on the open book (docs/74 Phase 2)', () => {
  it("leaves another book's mark on the same page, verse and word alone", () => {
    const store = createBookStore(TEACHER, () => MARK_ID);
    store.open(typed, 1);
    store.markWord({ n: 1, h: 0, w: 0, k: 'mistake' });
    store.open({ id: '7a2d3c9f-2e3b-4d4c-8f9a-1b2c3d4e5f60', version: VERSION, typed: true }, 1);
    store.eraseWord({ n: 1, h: 0, w: 0 });
    expect(Object.keys(store.state.getState().words)).toEqual([MARK_ID]);
  });
});
