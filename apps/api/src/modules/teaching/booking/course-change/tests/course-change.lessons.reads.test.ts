import { describe, expect, it } from 'vitest';
import { answerOfRejection, PG_ERRORS } from '@/common/db/testing/db-answer';
import { fakeDb } from '@/common/db/testing/fake-db';
import { CourseLessonRepo } from '@/modules/teaching/booking/course-change/course-change.lessons';

const AT = '2026-10-05T14:00:00Z';
const OF = { studentId: 's1', subscriptionId: 'p1' };

describe('CourseLessonRepo: what a change of days counts', () => {
  it("the course's own lessons, with what each means for the package", async () => {
    const row = (id: string, chargeable: boolean, makeup_of_id: string | null) => ({
      ...{ id, rule_id: 'r1', local_date: '2026-10-05', starts_at: AT, status: 'completed' },
      ...{ instant: false, makeup_of_id, lesson_students: [{ student_id: 's1', chargeable }] },
    });
    const t = fakeDb({ lessons: [{ data: [row('a', true, null), row('b', false, 'x')] }] });
    const rows = await new CourseLessonRepo(t.db).ofCourse({ ruleIds: ['r1'], studentId: 's1' });
    expect(rows).toEqual([
      expect.objectContaining({ id: 'a', chargeable: true, makeup: false, instant: false }),
      expect.objectContaining({ id: 'b', chargeable: false, makeup: true, instant: false }),
    ]);
    expect(t.argsOf('lessons', 'eq')).toEqual(['lesson_students.student_id', 's1']);
  });

  it('what is left to book: a number for an added student, null for everybody else', async () => {
    const t = fakeDb({ 'rpc:package_to_book': [{ data: 2 }, { data: null }] });
    const repo = new CourseLessonRepo(t.db);
    expect(await repo.toBook(OF)).toBe(2);
    expect(await repo.toBook(OF)).toBeNull();
    const asked = { p_student: 's1', p_subscription: 'p1' };
    expect(t.argsOf('rpc:package_to_book', 'rpc')).toEqual([asked]);
  });

  it("the package's lessons on another student's course, from the new first day", async () => {
    const t = fakeDb({ 'rpc:lessons_elsewhere': [{ data: 3 }, { error: PG_ERRORS.other }] });
    const repo = new CourseLessonRepo(t.db);
    expect(await repo.elsewhere('p1', '2026-10-01')).toBe(3);
    const asked = { p_subscription: 'p1', p_from: '2026-10-01' };
    expect(t.argsOf('rpc:lessons_elsewhere', 'rpc')).toEqual([asked]);
    expect(await answerOfRejection(repo.elsewhere('p1', '2026-10-01'))).toMatchObject({
      status: 500,
    });
  });

  it('a date a rule holds already is known by rule and day; a lesson without either is not', async () => {
    const row = (rule_id: string | null, local_date: string | null) => ({
      id: 'x',
      rule_id,
      local_date,
    });
    const rows = [row('r1', '2026-10-05'), row(null, '2026-10-05'), row('r1', null)];
    const t = fakeDb({ lessons: [{ data: rows }] });
    const held = await new CourseLessonRepo(t.db).held(['r1']);
    expect([...held]).toEqual(['r1:2026-10-05']);
    expect(t.argsOf('lessons', 'is')).toEqual(['rescheduled_from_id', null]);
  });
});
