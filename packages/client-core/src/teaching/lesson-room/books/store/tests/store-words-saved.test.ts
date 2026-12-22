import { describe, expect, it } from 'vitest';
import { savedBook } from '../book-saved.schemas';
import { BOOK_ID, MARK_ID, VERSION } from '../../testing/book-state.builder';

describe('a leader keeps the typed book across a reload (docs/74 Phase 2)', () => {
  const base = { page: 2, studentPerm: false, marks: {}, notes: {} };

  it('keeps the typed book and its word marks', () => {
    const word = { b: BOOK_ID, v: VERSION, p: 2, n: 12, h: 1, w: 3, l: null, k: 'mistake' };
    const kept = savedBook.parse({
      ...base,
      book: { id: BOOK_ID, version: VERSION, typed: true },
      words: { [MARK_ID]: word },
    });
    expect(kept.book?.typed).toBe(true);
    expect(kept.words[MARK_ID]).toEqual(word);
  });

  it('a book saved before typed books comes back with no word marks', () => {
    const kept = savedBook.parse({ ...base, book: { id: BOOK_ID, version: VERSION } });
    expect(kept.words).toEqual({});
  });
});
