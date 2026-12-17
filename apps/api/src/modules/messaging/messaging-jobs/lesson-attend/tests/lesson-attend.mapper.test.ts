import { describe, expect, it } from 'vitest';
import { attendLessonOf } from '@/modules/messaging/messaging-jobs/lesson-attend/lesson-attend.mapper';
import { aRow, GUARDIAN_LOGIN, STUDENT_ID, STUDENT_LOGIN } from './lesson-attend.row.builder';

describe('attendLessonOf', () => {
  it('a fresh lesson: nobody answered, one student, not a group', () => {
    const lesson = attendLessonOf(aRow().build());
    expect(lesson).toMatchObject({
      id: 'l-1',
      group: false,
      teacher_entered: false,
      family_request_pending: false,
      teacher: { profile_id: 'p-teacher', tz: 'Asia/Riyadh' },
    });
    expect(lesson.students.map((s) => [s.id, s.entered])).toEqual([[STUDENT_ID, false]]);
  });

  it('a pending family proposal is an answer; a rejected one or a teacher’s is not', () => {
    expect(attendLessonOf(aRow().proposal('pending', 'family').build()).family_request_pending).toBe(true);
    for (const [status, by] of [['rejected', 'family'], ['withdrawn', 'family'], ['pending', 'teacher']])
      expect(attendLessonOf(aRow().proposal(status ?? '', by ?? '').build()).family_request_pending).toBe(false);
  });

  it('a teacher row with entered_at: the teacher is in; one never entered is not', () => {
    expect(attendLessonOf(aRow().teacherIn().build()).teacher_entered).toBe(true);
    expect(attendLessonOf(aRow().teacherIn(null).build()).teacher_entered).toBe(false);
  });

  it('a student is in by their own login, their guardian’s or their join link', () => {
    const link = { link: { student_id: STUDENT_ID } };
    const joins = [{ user_id: STUDENT_LOGIN }, { user_id: GUARDIAN_LOGIN }, link];
    for (const join of joins)
      expect(attendLessonOf(aRow().joined(join).build()).students[0]?.entered).toBe(true);
  });

  it('someone else in the room, or a row never entered, does not count for the student', () => {
    const others = [{ user_id: 'p-other' }, { link: { student_id: 's-9' } }, { user_id: STUDENT_LOGIN, entered_at: null }];
    for (const join of others)
      expect(attendLessonOf(aRow().joined(join).build()).students[0]?.entered).toBe(false);
  });

  it('two students: a group lesson; a missing student row is dropped', () => {
    const base = aRow().build();
    const [link] = base.lesson_students;
    const row = aRow({ lesson_students: [link ?? { student: null }, { student: null }] }).build();
    expect(attendLessonOf(row)).toMatchObject({ group: true });
    expect(attendLessonOf(row).students).toHaveLength(1);
  });
});
