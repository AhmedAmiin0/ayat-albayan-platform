import { describe, expect, it } from 'vitest';
import { answerOfRejection, PG_ERRORS } from '@/common/db/testing/db-answer';
import { fakeDb } from '@/common/db/testing/fake-db';
import { PortalJoinRepo } from '@/modules/people/portal/join';

const LESSON = { id: 'l1', starts_at: 'S', ends_at: 'E', status: 'scheduled' };
const SECRET = /price|amount|note|reason|phone|email|\*/;

describe('PortalJoinRepo.oneOfAny: the lesson among the login students, one round trip', () => {
  it('reads the lesson by id among every student id, with the student it was found for', async () => {
    const f = fakeDb({ lesson_students: [{ data: [{ student_id: 's2', lesson: LESSON }] }] });
    const out = await new PortalJoinRepo(f.db).oneOfAny({
      studentIds: ['s1', 's2'],
      lessonId: 'l1',
    });
    expect(out).toEqual({ studentId: 's2', lesson: LESSON });
    expect(f.argsOf('lesson_students', 'in')).toEqual(['student_id', ['s1', 's2']]);
    expect(f.argsOf('lesson_students', 'eq')).toEqual(['lesson_id', 'l1']);
    expect(f.argsOf('lesson_students', 'limit')).toEqual([1]);
    expect(f.trips).toEqual(['lesson_students']);
    const select = String(f.argsOf('lesson_students', 'select')?.[0]);
    expect(select).toContain('meeting_mode');
    expect(select).toContain('rule:schedule_rules!lessons_rule_id_fkey(package, counted_on)');
    expect(select).not.toMatch(SECRET);
  });

  it('null when no student of the login is on it', async () => {
    const f = fakeDb({ lesson_students: [{ data: [] }] });
    expect(
      await new PortalJoinRepo(f.db).oneOfAny({ studentIds: ['s1'], lessonId: 'l9' }),
    ).toBeNull();
  });

  it('a login with no students never queries', async () => {
    const f = fakeDb({});
    expect(await new PortalJoinRepo(f.db).oneOfAny({ studentIds: [], lessonId: 'l1' })).toBeNull();
    expect(f.trips).toEqual([]);
  });

  it('a failed read is a 500 naming the code', async () => {
    const f = fakeDb({ lesson_students: [{ error: PG_ERRORS.other }] });
    const read = new PortalJoinRepo(f.db).oneOfAny({ studentIds: ['s1'], lessonId: 'l1' });
    expect((await answerOfRejection(read)).status).toBe(500);
  });
});

describe('PortalJoinRepo.roomLessons: after the end, who is inside and who was', () => {
  it('reads everyone who entered the room; only those not left are inside', async () => {
    const lesson = { id: 'l1', ends_at: 'E', status: 'scheduled', room_ended_at: null };
    const person = { role: 'teacher', user_id: 'p-t', join_link_id: null, link: null };
    const left = { ...person, user_id: 'p-x', left_at: 'L' };
    const f = fakeDb({
      lessons: [{ data: [lesson] }],
      classroom_participants: [
        { data: [{ lesson_id: 'l1', ...person, left_at: null }, { lesson_id: 'l1', ...left }] },
      ],
    });
    const out = await new PortalJoinRepo(f.db).roomLessons(['l1']);
    const noLink = { join_link_id: null, student_id: null };
    const entered = ['p-t', 'p-x'].map((user_id) => ({ user_id, ...noLink }));
    expect(out).toEqual([{ ...lesson, inside: [{ role: 'teacher', link: null }], entered }]);
    expect(f.argsOf('classroom_participants', 'in')).toEqual(['lesson_id', ['l1']]);
    expect(f.argsOf('classroom_participants', 'not')).toEqual(['entered_at', 'is', null]);
  });
});
