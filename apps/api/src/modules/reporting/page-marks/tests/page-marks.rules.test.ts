import { describe, expect, it } from 'vitest';
import {
  BOOK,
  LESSON,
  OTHER_BOOK,
  OTHER_STUDENT,
  pageMark,
  STUDENT,
  TEACHER_ID,
} from '@/modules/reporting/page-marks/page-marks.fakes';
import {
  bookRefusal,
  booksOf,
  dedupePageMarks,
  mayReadPageMarks,
  refusalStatus,
  saveRefusal,
} from '@/modules/reporting/page-marks/page-marks.rules';

const check = (over: { teacherId?: string | null; studentId?: string } = {}) => ({
  lesson: LESSON,
  teacherId: TEACHER_ID,
  studentId: STUDENT,
  ...over,
});

describe('saveRefusal: the lesson teacher saves, for a student on the lesson', () => {
  it('the lesson teacher saving for a student on the lesson: no refusal', () => {
    expect(saveRefusal(check())).toBeNull();
  });

  it('another teacher, or a login with no teacher row, is refused first', () => {
    expect(saveRefusal(check({ teacherId: 'another' }))).toBe('not_lesson_teacher');
    expect(saveRefusal(check({ teacherId: null, studentId: OTHER_STUDENT }))).toBe(
      'not_lesson_teacher',
    );
  });

  it('a student who is not on the lesson is refused', () => {
    expect(saveRefusal(check({ studentId: OTHER_STUDENT }))).toBe('student_not_on_lesson');
  });

  it('the teacher is 403; the student and a closed book are 400', () => {
    const codes = ['not_lesson_teacher', 'student_not_on_lesson', 'book_not_open'] as const;
    expect(codes.map(refusalStatus)).toEqual([403, 400, 400]);
  });
});

describe('bookRefusal: every marked book is one the lesson teacher may open', () => {
  it('all books open: no refusal', () => {
    expect(bookRefusal([BOOK], [BOOK, OTHER_BOOK])).toBeNull();
  });

  it('one closed book refuses the whole batch', () => {
    expect(bookRefusal([BOOK, OTHER_BOOK], [BOOK])).toBe('book_not_open');
    expect(bookRefusal([BOOK], [])).toBe('book_not_open');
  });
});

describe('booksOf and dedupePageMarks', () => {
  it('names each marked book once', () => {
    const marks = [pageMark(1), pageMark(2), pageMark(3, { book_id: OTHER_BOOK })];
    expect(booksOf(marks)).toEqual([BOOK, OTHER_BOOK]);
  });

  it('keeps the first of each mark id, in the order sent', () => {
    const marks = [pageMark(1), pageMark(2), pageMark(1, { kind: 'note' })];
    expect(dedupePageMarks(marks)).toEqual([marks[0], marks[1]]);
    expect(dedupePageMarks([])).toEqual([]);
  });
});

describe('mayReadPageMarks: the lesson teacher or an admin', () => {
  it('reads as the lesson teacher or as an admin', () => {
    expect(mayReadPageMarks({ admin: false, teacherId: TEACHER_ID, lesson: LESSON })).toBe(true);
    expect(mayReadPageMarks({ admin: true, teacherId: null, lesson: LESSON })).toBe(true);
  });

  it('another teacher, or nobody, may not', () => {
    expect(mayReadPageMarks({ admin: false, teacherId: 'another', lesson: LESSON })).toBe(false);
    expect(mayReadPageMarks({ admin: false, teacherId: null, lesson: LESSON })).toBe(false);
  });
});
