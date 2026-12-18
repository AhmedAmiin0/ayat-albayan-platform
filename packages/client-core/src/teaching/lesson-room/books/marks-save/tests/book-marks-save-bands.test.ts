import { describe, expect, it } from 'vitest';
import { BOOK_ID, MARK_ID, OTHER_MARK_ID, VERSION } from '../../testing/book-state.builder';
import { STUDENT_ID } from '../../testing/lesson-book.builder';
import { bookBatchKey, bookSaveStatus, pageMarksBody } from '..';

const band = (c: 'yellow' | 'pink' = 'yellow') => ({
  id: OTHER_MARK_ID,
  b: BOOK_ID,
  v: VERSION,
  p: 4,
  x: 0.1,
  y: 0.2,
  w: 0.5,
  h: 0.04,
  c,
});
const ring = { id: MARK_ID, b: BOOK_ID, v: VERSION, p: 4, x: 0.5, y: 0.5, k: 'mistake' as const };

describe('book marks save: highlighter bands (docs/78 Part 1)', () => {
  it('sends each band as a highlight mark with its size and colour, after the rings', () => {
    const [first, second] = pageMarksBody([{ ...ring, note: null }], [band()]);
    expect(first).toMatchObject({ kind: 'mistake' });
    expect([{ ...first, kind: undefined }, second]).toEqual([
      { id: MARK_ID, book_id: BOOK_ID, book_version: VERSION, page: 4, x: 0.5, y: 0.5 },
      {
        id: OTHER_MARK_ID,
        book_id: BOOK_ID,
        book_version: VERSION,
        page: 4,
        x: 0.1,
        y: 0.2,
        kind: 'highlight',
        w: 0.5,
        h: 0.04,
        color: 'yellow',
      },
    ]);
  });

  it('a recoloured band is a new batch, and «saved» turns back to idle', () => {
    const keys = new Map<string, string>();
    let n = 0;
    const make = () => `key-${(n += 1)}`;
    const marks = pageMarksBody([], [band()]);
    const first = bookBatchKey(keys, { student: STUDENT_ID, marks, make });
    const pink = pageMarksBody([], [band('pink')]);
    expect(bookBatchKey(keys, { student: STUDENT_ID, marks: pink, make })).not.toBe(first);
    const now = { studentId: STUDENT_ID, rings: [], bands: [band()] };
    const changed = { ...now, bands: [band('pink')] };
    expect(bookSaveStatus('success', { last: now, now })).toBe('success');
    expect(bookSaveStatus('success', { last: now, now: changed })).toBe('idle');
  });
});
