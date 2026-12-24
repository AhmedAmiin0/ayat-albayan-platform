import { reportContentSchema, type LessonPageMark } from '@ab/shared';
import { describe, expect, it } from 'vitest';
import { pageLinesOf } from '../page-lines';
import { verseMarkKey, verseMarksOf, withKeptVerseMarks, withoutVerseMark } from '../verse-marks';

const STUDENT = '51000000-0000-4000-8000-000000000001';
const OTHER = '51000000-0000-4000-8000-000000000002';
const BOOK = 'b0000000-0000-4000-8000-000000000001';

const word = (over: Partial<LessonPageMark> = {}): LessonPageMark => ({
  student_id: STUDENT,
  book_id: BOOK,
  book_title: 'تحفة الأطفال',
  page: 2,
  kind: 'mistake',
  note: null,
  verse: 12,
  half: 1,
  word_text: 'كَرِّرَنَّهْ',
  letter_text: null,
  ...over,
});
const ring: LessonPageMark = {
  student_id: STUDENT,
  book_id: BOOK,
  book_title: 'نور البيان',
  page: 3,
  kind: 'mistake',
  note: null,
};

describe('typed book words in the report form (docs/74 Phase 2)', () => {
  it("this student's word marks become one kept line each, in the order marked", () => {
    const marks = [
      word(),
      word({ student_id: OTHER }),
      word({ verse: 3, half: 0, letter_text: 'رِّ', kind: 'note', note: 'أظهر' }),
    ];
    expect(verseMarksOf(marks, STUDENT)).toEqual([
      {
        book_id: BOOK,
        book: 'تحفة الأطفال',
        verse: 12,
        half: 1,
        word: 'كَرِّرَنَّهْ',
        letter: null,
        kind: 'mistake',
        note: null,
      },
      {
        book_id: BOOK,
        book: 'تحفة الأطفال',
        verse: 3,
        half: 0,
        word: 'كَرِّرَنَّهْ',
        letter: 'رِّ',
        kind: 'note',
        note: 'أظهر',
      },
    ]);
  });

  it('a ring is a page line, never a word line; a word mark is never a page line', () => {
    expect(verseMarksOf([ring], STUDENT)).toEqual([]);
    expect(pageLinesOf([ring, word()], STUDENT).map((l) => l.page)).toEqual([3]);
  });

  it('the same word marked twice alike is one line', () => {
    expect(verseMarksOf([word(), word()], STUDENT)).toHaveLength(1);
  });

  it('leaves out a word whose text could not be read', () => {
    expect(verseMarksOf([word({ word_text: '' })], STUDENT)).toEqual([]);
  });

  it('an untouched form takes the stored words; once the teacher removed one, hers stand', () => {
    const stored = verseMarksOf([word(), word({ verse: 3 })], STUDENT);
    const empty = reportContentSchema.parse({});
    const kept = withKeptVerseMarks(empty, stored);
    expect(kept.verseMarks).toHaveLength(2);
    const first = stored[0];
    if (!first) throw new Error('no line');
    const removed = {
      ...kept,
      verseMarks: withoutVerseMark(kept.verseMarks ?? [], verseMarkKey(first)),
    };
    expect(withKeptVerseMarks(removed, stored).verseMarks).toHaveLength(1);
    expect(withKeptVerseMarks(empty, undefined)).toBe(empty);
  });
});
