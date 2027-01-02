import { describe, expect, it } from 'vitest';
import { answerOfRejection, PG_ERRORS } from '@/common/db/testing/db-answer';
import { fakeDb } from '@/common/db/testing/fake-db';
import { lessonRow, S1 } from '@/modules/people/portal/portal.fakes';
import { attendee } from '@/modules/people/portal/portal.family.fakes';
import type { PortalLessonRow } from './portal-lessons.repo';
import { LessonReturnsRepo } from './lesson-returns.repo';

const NOW = new Date('2026-10-27T16:10:00.000Z');
const TWO = [{ student_id: S1 }, { student_id: 'other' }];
const told = attendee('other', { attendance: 'on_time', student: { guardian_id: 'g-b' } });
const closed = (over: Partial<PortalLessonRow> = {}) =>
  lessonRow({ status: 'completed', lesson_students: TWO, ...over });

const read = (rows: PortalLessonRow[], everybody = [attendee(S1), told], now = NOW) => {
  const f = fakeDb({ lessons: [{ data: rows.map(({ id }) => ({ id, everybody })) }] });
  return { f, found: new LessonReturnsRepo(f.db).of({ rows, studentId: S1, now }) };
};

describe('LessonReturnsRepo: the closed lessons a child may still go back to', () => {
  it('another family’s report closed the running lesson, the own one is to come: yes', async () => {
    const { f, found } = read([closed({ id: 'a' }), lessonRow({ id: 'b' })]);
    expect([...(await found)]).toEqual(['a']);
    expect(f.argsOf('lessons', 'in')).toEqual(['id', ['a']]);
  });

  it('the own report was sent, or the other child is a sibling: no', async () => {
    const own = [attendee(S1, { attendance: 'late' }), told];
    const siblings = [attendee(S1), attendee('other', { attendance: 'late' })];
    expect((await read([closed()], own).found).size).toBe(0);
    expect((await read([closed()], siblings).found).size).toBe(0);
  });

  it.each([
    ['an open lesson', lessonRow({ lesson_students: TWO }), NOW],
    ['a child alone', closed({ lesson_students: [{ student_id: S1 }] }), NOW],
    ['another outcome', closed({ status: 'no_show' }), NOW],
    ['a room ended for everyone', closed({ room_ended_at: '2026-10-27T16:05:00.000Z' }), NOW],
    ['after the end', closed(), new Date('2026-10-27T16:30:01.000Z')],
  ])('%s is not even read', async (_name, row, now) => {
    const { f, found } = read([row], [attendee(S1), told], now);
    expect((await found).size).toBe(0);
    expect(f.calls).toEqual([]);
  });

  it('at the very end it still counts; a failed read is the api’s own error', async () => {
    const at = new Date('2026-10-27T16:30:00.000Z');
    expect((await read([closed()], undefined, at).found).size).toBe(1);
    const f = fakeDb({ lessons: [{ error: PG_ERRORS.unique }] });
    const failed = new LessonReturnsRepo(f.db).of({ rows: [closed()], studentId: S1, now: NOW });
    expect(await answerOfRejection(failed)).toMatchObject({ status: 409 });
  });
});
