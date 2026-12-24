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
      family_acted: false,
      teacher: { profile_id: 'p-teacher', tz: 'Asia/Riyadh' },
    });
    expect(lesson.students.map((s) => [s.id, s.entered])).toEqual([[STUDENT_ID, false]]);
  });

  it('a lesson of a group course is a group also while one student sits in it', () => {
    const only = (counted_on: string) => attendLessonOf(aRow({ rule: { counted_on } }).build());
    expect(only('seat').group).toBe(true);
    expect(only('package').group).toBe(false);
  });

  it('any family proposal is an answer, whatever came of it; a teacher’s is not (docs/76 §5)', () => {
    expect(attendLessonOf(aRow().proposal('family').build()).family_acted).toBe(true);
    expect(attendLessonOf(aRow().proposal('teacher').build()).family_acted).toBe(false);
  });

  it('a teacher row with entered_at: the teacher is in; one never entered is not', () => {
    expect(attendLessonOf(aRow().teacherIn().build()).teacher_entered).toBe(true);
    expect(attendLessonOf(aRow().teacherIn(null).build()).teacher_entered).toBe(false);
  });

  it('a student is in by their own login, their guardian’s or their join link', () => {
    const link = { link: { student_id: STUDENT_ID, sent_for_student_id: null } };
    const joins = [{ user_id: STUDENT_LOGIN }, { user_id: GUARDIAN_LOGIN }, link];
    for (const join of joins)
      expect(attendLessonOf(aRow().joined(join).build()).students[0]?.entered).toBe(true);
  });

  it('a join link staff sent for the student (sent_for_student_id) counts as theirs', () => {
    const sent = { link: { student_id: null, sent_for_student_id: STUDENT_ID } };
    expect(attendLessonOf(aRow().joined(sent).build()).students[0]?.entered).toBe(true);
    const other = { link: { student_id: null, sent_for_student_id: 's-9' } };
    expect(attendLessonOf(aRow().joined(other).build()).students[0]?.entered).toBe(false);
  });

  it('a lesson moved in place: an entry before the move, since left, was for the old time', () => {
    const moved = { time_edited_at: '2026-12-21T11:58:00+00:00' };
    const gone = (entered_at: string) => ({ entered_at, left_at: '2026-12-21T11:57:59Z' });
    const before = aRow(moved)
      .joined({ role: 'teacher', ...gone('2026-12-21T11:00:00Z') })
      .joined({ user_id: STUDENT_LOGIN, ...gone('2026-12-21T11:10:00Z') });
    const old = attendLessonOf(before.build());
    expect([old.teacher_entered, old.students[0]?.entered]).toEqual([false, false]);
    const again = aRow(moved)
      .teacherIn('2026-12-21T11:58:00.000Z')
      .joined({ user_id: STUDENT_LOGIN, entered_at: '2026-12-21T12:30:00Z' });
    const now = attendLessonOf(again.build());
    expect([now.teacher_entered, now.students[0]?.entered]).toEqual([true, true]);
  });

  it('in the room when the lesson moved and still there: answered, never rung inside', () => {
    const stayed = aRow({ time_edited_at: '2026-12-21T11:58:00+00:00' })
      .teacherIn('2026-12-21T11:50:00Z')
      .joined({ user_id: STUDENT_LOGIN, entered_at: '2026-12-21T11:51:00Z' });
    const lesson = attendLessonOf(stayed.build());
    expect([lesson.teacher_entered, lesson.students[0]?.entered]).toEqual([true, true]);
  });

  it('someone else in the room, or a row never entered, does not count for the student', () => {
    const others = [{ user_id: 'p-other' }, { link: { student_id: 's-9', sent_for_student_id: null } }, { user_id: STUDENT_LOGIN, entered_at: null }];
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
