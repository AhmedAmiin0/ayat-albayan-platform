import { describe, expect, it } from 'vitest';
import { BOOK_ID, MARK_ID, OTHER_MARK_ID, VERSION } from '../../testing/book-state.builder';
import { STUDENT_ID } from '../../testing/lesson-book.builder';
import { bookSaveStatus, pageMarksBody } from '..';

const word = (over: object = {}) => ({
  id: MARK_ID,
  b: BOOK_ID,
  v: VERSION,
  p: 2,
  n: 12,
  h: 1 as const,
  w: 3,
  l: null,
  k: 'mistake' as const,
  note: null,
  ...over,
});

describe('book marks save: typed book words (docs/74 Phase 2)', () => {
  it('sends a word mark with its locator, a letter and a note only when set', () => {
    const body = pageMarksBody(
      [],
      [],
      [word(), word({ id: OTHER_MARK_ID, l: 2, k: 'note', note: 'أظهر' })],
    );
    expect(body).toEqual([
      {
        id: MARK_ID,
        book_id: BOOK_ID,
        book_version: VERSION,
        page: 2,
        kind: 'mistake',
        verse: 12,
        half: 1,
        word: 3,
      },
      {
        id: OTHER_MARK_ID,
        book_id: BOOK_ID,
        book_version: VERSION,
        page: 2,
        kind: 'note',
        verse: 12,
        half: 1,
        word: 3,
        letter: 2,
        note: 'أظهر',
      },
    ]);
  });

  it('a changed word mark makes «saved» stale', () => {
    const last = { rings: [], bands: [], words: [word()], studentId: STUDENT_ID };
    expect(bookSaveStatus('success', { last, now: last })).toBe('success');
    const now = { ...last, words: [word({ l: 1 })] };
    expect(bookSaveStatus('success', { last, now })).toBe('idle');
  });
});
