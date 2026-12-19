import { describe, expect, it } from 'vitest';
import { BOOK, LISTED, STUDENT } from '@/modules/reporting/page-marks/page-marks.fakes';
import {
  toPageMarksList,
  toSavedPageMarks,
} from '@/modules/reporting/page-marks/page-marks.mapper';

const stored = (over: object = {}) => ({
  student_id: STUDENT,
  book_id: BOOK,
  page: 14,
  kind: 'note',
  note: 'مد',
  lesson_books: { title: 'نور البيان' },
  ...over,
});

describe('page marks mapper', () => {
  it("lists each stored mark with its book's title", () => {
    expect(toPageMarksList([stored()])).toEqual({ marks: [LISTED] });
  });

  it('a mark with no note lists a null note', () => {
    expect(toPageMarksList([stored({ note: null })]).marks[0]?.note).toBeNull();
  });

  it('lists a highlighter band like a ring, so the report counts it (docs/78)', () => {
    const band = toPageMarksList([stored({ kind: 'highlight', note: null })]).marks[0];
    expect(band?.kind).toBe('highlight');
  });

  it('refuses a stored kind the contract does not know, or a mark without its book', () => {
    expect(() => toPageMarksList([stored({ kind: 'shade' })])).toThrow();
    expect(() => toPageMarksList([stored({ lesson_books: null })])).toThrow();
  });

  it("reads the save function's single row; no row is an error", () => {
    expect(toSavedPageMarks([{ saved: 2, replayed: true }])).toEqual({ saved: 2, replayed: true });
    expect(() => toSavedPageMarks([])).toThrow();
    expect(() => toSavedPageMarks(null)).toThrow();
  });
});
