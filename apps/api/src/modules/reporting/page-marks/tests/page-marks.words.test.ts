import { describe, expect, it } from 'vitest';
import { BOOK, pageMark, STUDENT, wordMark } from '@/modules/reporting/page-marks/page-marks.fakes';
import { toPageMarksList } from '@/modules/reporting/page-marks/page-marks.mapper';
import { markRefs, textRefusal } from '@/modules/reporting/page-marks/page-marks.rules';
import { aTypedBook } from '@/modules/teaching/student-recordings/lesson-books/testing';

const V1 = 'a'.repeat(64);
const V2 = 'b'.repeat(64);
const fixed = aTypedBook();
const verse1 = fixed.chapters[0]?.verses[0];
if (verse1) verse1.sadr = 'تَقُولُ رَاجِي رَحْمَةِ الْغَفُورِ';
const texts = new Map([
  [`${BOOK}:${V1}`, aTypedBook()],
  [`${BOOK}:${V2}`, fixed],
]);

const stored = (over: object = {}) => ({
  student_id: STUDENT,
  book_id: BOOK,
  book_version: V1,
  page: 1,
  kind: 'mistake',
  note: null,
  verse: 1,
  half: 0,
  word: 0,
  letter: null,
  lesson_books: { title: 'تحفة الأطفال' },
  ...over,
});

describe('typed book word marks in the report list (docs/74 Phase 2)', () => {
  it('reads the word from the mark’s own version, so a later fix never moves it', () => {
    const [old, fresh] = toPageMarksList([stored(), stored({ book_version: V2 })], texts).marks;
    expect(old).toMatchObject({ verse: 1, half: 0, word_text: 'يَقُولُ', letter_text: null });
    expect(fresh?.word_text).toBe('تَقُولُ');
  });

  it('names the marked letter with its tashkeel', () => {
    const [mark] = toPageMarksList([stored({ half: 1, word: 1, letter: 1 })], texts).marks;
    expect(mark).toMatchObject({ word_text: 'سُلَيْمَانُ', letter_text: 'لَ' });
  });

  it('a PDF ring lists as before, with no word fields', () => {
    const ring = {
      ...stored({ verse: null, half: null, word: null, letter: null }),
      x: 0.1,
      y: 0.2,
    };
    const [mark] = toPageMarksList([ring], texts).marks;
    expect(mark).not.toHaveProperty('word_text');
    expect(mark).not.toHaveProperty('verse');
  });
});

describe('the save refuses a word the marked version does not hold', () => {
  it('names each typed version once', () => {
    expect(markRefs([wordMark(1), wordMark(2), wordMark(3, { book_version: V2 })])).toEqual([
      { bookId: BOOK, version: V1 },
      { bookId: BOOK, version: V2 },
    ]);
  });

  it('refuses a ring on a typed book version, takes one on a PDF book', () => {
    expect(textRefusal([pageMark(1, { book_version: V1 })], texts)).toBe('mark_off_text');
    expect(textRefusal([pageMark(1, { book_version: 'c'.repeat(64) })], texts)).toBeNull();
  });

  it('takes words and letters that exist, refuses any that do not', () => {
    expect(textRefusal([wordMark(1, { verse: 2, half: 1, word: 3, letter: 0 })], texts)).toBeNull();
    for (const bad of [
      { verse: 3 },
      { word: 9 },
      { letter: 12 },
      { book_version: 'c'.repeat(64) },
    ]) {
      expect(textRefusal([wordMark(1, bad)], texts)).toBe('mark_off_text');
    }
  });
});
