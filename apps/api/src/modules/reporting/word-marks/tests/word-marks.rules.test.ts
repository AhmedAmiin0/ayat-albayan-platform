import { describe, expect, it } from 'vitest';
import { dedupeMarks, mayReadMarks, refusalStatus, saveRefusal } from '@/modules/reporting/word-marks/word-marks.rules';
import { LESSON, OTHER_STUDENT, STUDENT, TEACHER_ID } from '@/modules/reporting/word-marks/word-marks.fakes';

const check = (over: { teacherId?: string | null; studentId?: string } = {}) => ({
  lesson: LESSON,
  teacherId: TEACHER_ID,
  studentId: STUDENT,
  ...over,
});

describe('saveRefusal: only the lesson teacher saves, for a student on the lesson', () => {
  it('the lesson teacher saving for a student on the lesson: no refusal', () => {
    expect(saveRefusal(check())).toBeNull();
  });

  it('another teacher, or a login with no teacher row, is not the lesson teacher', () => {
    expect(saveRefusal(check({ teacherId: 'another' }))).toBe('not_lesson_teacher');
    expect(saveRefusal(check({ teacherId: null }))).toBe('not_lesson_teacher');
  });

  it('a student who is not on the lesson is refused', () => {
    expect(saveRefusal(check({ studentId: OTHER_STUDENT }))).toBe('student_not_on_lesson');
  });

  it('the teacher check comes first: another teacher learns nothing about the students', () => {
    expect(saveRefusal(check({ teacherId: null, studentId: OTHER_STUDENT }))).toBe('not_lesson_teacher');
  });

  it('a refusal is 403 for the teacher and 400 for the student', () => {
    expect([refusalStatus('not_lesson_teacher'), refusalStatus('student_not_on_lesson')]).toEqual([
      403, 400,
    ]);
  });
});

describe('mayReadMarks: the lesson teacher or an admin', () => {
  it('reads as the lesson teacher or as an admin', () => {
    expect(mayReadMarks({ admin: false, teacherId: TEACHER_ID, lesson: LESSON })).toBe(true);
    expect(mayReadMarks({ admin: true, teacherId: null, lesson: LESSON })).toBe(true);
  });

  it('another teacher, or nobody, may not', () => {
    expect(mayReadMarks({ admin: false, teacherId: 'another', lesson: LESSON })).toBe(false);
    expect(mayReadMarks({ admin: false, teacherId: null, lesson: LESSON })).toBe(false);
  });
});

describe('dedupeMarks', () => {
  it('keeps one of each word and kind, in the order first sent', () => {
    const marks = [
      { word: '2:255:1', kind: 'mistake' },
      { word: '2:255:2', kind: 'tajweed' },
      { word: '2:255:1', kind: 'mistake' },
      { word: '2:255:1', kind: 'note' },
    ] as const;
    expect(dedupeMarks(marks)).toEqual([marks[0], marks[1], marks[3]]);
  });

  it('an empty batch stays empty', () => {
    expect(dedupeMarks([])).toEqual([]);
  });
});
