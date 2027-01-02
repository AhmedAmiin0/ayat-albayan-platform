import { describe, expect, it } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { CourseLessonRepo } from '@/modules/teaching/booking/course-change/course-change.lessons';
import { TOLD_MARK } from '@/modules/teaching/lessons';

const AT = '2027-01-10T15:00:00.000Z';
const reading = (data: unknown[]) => {
  const fake = fakeDb({ lessons: [{ data }] });
  return { ...fake, repo: new CourseLessonRepo(fake.db) };
};

describe('CourseLessonRepo', () => {
  it('the open lessons that move, each with its teacher and whom they stand in for', async () => {
    const row = {
      ...{ id: 'l1', status: 'scheduled', rule_id: 'r1', starts_at: AT },
      ...{ teacher_id: 'omar', stand_in_for: 'khaled', lesson_students: [] },
    };
    const { repo, calls, argsOf } = reading([row]);
    expect(await repo.openFrom(['r1'], new Date(AT))).toEqual([row]);
    expect(argsOf('lessons', 'select')).toEqual([
      `id, status, rule_id, starts_at, teacher_id, stand_in_for, ${TOLD_MARK}`,
    ]);
    expect(argsOf('lessons', 'gte')).toEqual(['starts_at', AT]);
    expect(calls.find((c) => c.method === 'in')?.args).toEqual(['rule_id', ['r1']]);
  });

  it('what the course uses: paid when one seat is, a makeup when it stands for another', async () => {
    const row = {
      ...{ id: 'l1', rule_id: 'r1', local_date: '2027-01-10', starts_at: AT, status: 'held' },
      ...{ instant: false, makeup_of_id: 'l0', lesson_students: [{ chargeable: true }] },
    };
    const { repo, argsOf } = reading([row]);
    expect(await repo.ofCourse({ ruleIds: ['r1'], studentId: 's1' })).toEqual([
      {
        ...{ id: 'l1', rule_id: 'r1', local_date: '2027-01-10', starts_at: AT, status: 'held' },
        ...{ chargeable: true, makeup: true, instant: false },
      },
    ]);
    expect(argsOf('lessons', 'eq')).toEqual(['lesson_students.student_id', 's1']);
  });

  it('the days a rule already holds; a row without a rule or a day holds none', async () => {
    const held = { id: 'l1', rule_id: 'r1', local_date: '2027-01-10' };
    const { repo } = reading([held, { ...held, rule_id: null }, { ...held, local_date: null }]);
    expect(await repo.held(['r1'])).toEqual(new Set(['r1:2027-01-10']));
  });
});

describe('CourseLessonRepo.openFrom: the lessons a course change moves', () => {
  const row = (id: string, status: 'draft' | 'submitted') => ({
    id,
    status: 'scheduled',
    rule_id: 'r1',
    starts_at: '2026-10-05T14:00:00Z',
    lesson_students: [{ student_id: 's1', report: { status } }],
  });

  it('leaves the one of today that already holds a sent report', async () => {
    const { repo } = reading([row('a', 'submitted'), row('b', 'draft')]);
    const open = await repo.openFrom(['r1'], new Date('2026-10-05T00:00:00Z'));
    expect(open.map((l) => l.id)).toEqual(['b']);
  });
});
