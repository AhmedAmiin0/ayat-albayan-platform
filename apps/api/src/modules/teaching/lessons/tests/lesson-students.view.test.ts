import { describe, expect, it } from 'vitest';
import { toLessonStudents } from '@/modules/teaching/lessons/lesson-students.view';
import { LESSON_ID, lessonRow, STUDENT_ID } from '@/modules/teaching/lessons/lessons.fakes';

const OTHER_ID = '00000000-0000-4000-8000-0000000000c9';
const ctx = { role: 'admin' as const, seq: new Map<string, number>() };
const other = {
  student_id: OTHER_ID,
  attendance: null,
  chargeable: false,
  student: { id: OTHER_ID, code: 'AB-0184', name: 'أسماء', tz: 'Africa/Cairo' },
};
const makeup = (status: 'scheduled' | 'cancelled_by_admin') => ({
  id: 'mk1',
  starts_at: '2026-10-05T14:00:00+00:00',
  status,
  makeup_student_id: STUDENT_ID,
});

describe('toLessonStudents', () => {
  it('sorts by Arabic name and fills the lesson number of each student', () => {
    const row = lessonRow({ lesson_students: [...lessonRow().lesson_students, other] });
    const seq = new Map([[`${LESSON_ID}:${STUDENT_ID}`, 4]]);
    const students = toLessonStudents(row, { ...ctx, seq });
    expect(students.map((s) => [s.id, s.seq])).toEqual([
      [OTHER_ID, null],
      [STUDENT_ID, 4],
    ]);
  });

  it('blanks the code, name and tz of a student row that did not load', () => {
    const row = lessonRow({ lesson_students: [{ ...other, student: null }] });
    expect(toLessonStudents(row, ctx)[0]).toMatchObject({ code: '', name: '', tz: '' });
  });

  it('shows the open makeup of a miss, never a cancelled one', () => {
    const open = toLessonStudents(lessonRow({ makeups: [makeup('scheduled')] }), ctx)[0];
    expect(open?.makeup).toEqual({ lesson_id: 'mk1', starts_at: '2026-10-05T14:00:00.000Z' });
    const closed = toLessonStudents(lessonRow({ makeups: [makeup('cancelled_by_admin')] }), ctx)[0];
    expect(closed?.makeup).toBeNull();
  });
});
