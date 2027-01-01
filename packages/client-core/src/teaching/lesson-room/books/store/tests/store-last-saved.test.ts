import { describe, expect, it } from 'vitest';
import { memoryMushafStorage } from '../../../mushaf/testing/mushaf-storage.fake';
import { BOOK_ID, MARK_ID, TEACHER, VERSION } from '../../testing/book-state.builder';
import { createBookStore } from '../book-store';

const KEY = 'meeting-M1';
const book = { id: BOOK_ID, version: VERSION };
const storeOn = (storage: ReturnType<typeof memoryMushafStorage>) =>
  createBookStore(TEACHER, () => MARK_ID, { key: KEY, storage });

describe('the last book across a reload (docs/82 §4)', () => {
  it('is saved with the marks, so a reloaded leader can show it again', () => {
    const storage = memoryMushafStorage();
    const before = storeOn(storage);
    before.open(book, 14);
    before.close();
    expect(storeOn(storage).state.getState()).toMatchObject({
      book: null,
      last: { book, page: 14 },
    });
  });

  it('a value saved before it still gives its book, marks and notes', () => {
    const mark = { b: BOOK_ID, v: VERSION, p: 14, x: 0.5, y: 0.25, k: 'note' };
    const old = {
      book,
      page: 14,
      studentPerm: true,
      marks: { [MARK_ID]: mark },
      bands: {},
      words: {},
      notes: { [MARK_ID]: 'مد' },
    };
    const storage = memoryMushafStorage();
    storage.write(`book:${KEY}`, JSON.stringify({ state: old, version: 1 }));
    expect(storeOn(storage).state.getState()).toMatchObject({ ...old, last: null });
  });

  it('forgetting it tells nobody and touches no mark', () => {
    const store = storeOn(memoryMushafStorage());
    const sent: unknown[] = [];
    store.open(book, 14);
    store.mark({ p: 14, x: 0.5, y: 0.25, k: 'mistake' });
    store.close();
    store.onSend((msg) => sent.push(msg));
    store.forgetLast();
    expect(store.state.getState().last).toBeNull();
    expect(Object.keys(store.state.getState().marks)).toEqual([MARK_ID]);
    expect(sent).toEqual([]);
  });
});
