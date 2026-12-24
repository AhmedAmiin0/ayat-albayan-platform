import { OCCUPYING_LESSON_STATUSES } from '@ab/schedule';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeDb, type FakeResult } from '@/common/db/testing/fake-db';
import { TeacherFitRepo } from '@/modules/people/teachers/fit/teacher-fit.repo';

const NOW = '2027-01-04T09:00:00.000Z';
const STILL_RUNS = 'ends_on.is.null,ends_on.gte.2027-01-04';
const none: FakeResult = { data: [] };
const by = (student_id: string, teacher_id: string) => ({ student_id, by: { teacher_id } });

function over(results: Record<string, FakeResult[]>) {
  const fake = fakeDb(results);
  const filters = (table: string) =>
    fake.calls
      .filter((c) => c.table === table && !['select', 'limit'].includes(c.method))
      .map((c) => [c.method, ...c.args]);
  return { ...fake, filters, repo: new TeacherFitRepo(fake.db) };
}

describe('TeacherFitRepo', () => {
  beforeEach(() => vi.useFakeTimers({ now: new Date(NOW), toFake: ['Date'] }));
  afterEach(() => vi.useRealTimers());

  it('the rule is on until a row says otherwise', async () => {
    const off = { key: 'gender_rule', value: false };
    const { repo } = over({ settings: [none, { data: [off] }] });
    expect([await repo.ruleOn(), await repo.ruleOn()]).toEqual([true, false]);
  });

  it('a teacher who is gone has no gender; nobody asked costs no query', async () => {
    const { repo, trips } = over({ teachers: [{ data: { gender: 'male' } }, { data: null }] });
    expect([await repo.teacherGender('m'), await repo.teacherGender('x')]).toEqual(['male', null]);
    expect([await repo.students([]), await repo.plannedMen([])]).toEqual([[], new Map()]);
    expect(trips).toEqual(['teachers', 'teachers']);
  });

  it('the men of today: a rule that still runs, or a lesson ahead', async () => {
    const { repo, filters } = over({
      schedule_rule_students: [{ data: [by('girl', 'a'), by('girl', 'b')] }],
      lesson_students: [{ data: [by('girl', 'b')] }],
    });
    expect(await repo.plannedMen(['girl', 'other'])).toEqual(
      new Map([
        ['girl', ['a', 'b']],
        ['other', []],
      ]),
    );
    expect(filters('schedule_rule_students')).toEqual([
      ['in', 'student_id', ['girl', 'other']],
      ['eq', 'by.teacher.gender', 'male'],
      ['neq', 'by.status', 'ended'],
      ['or', STILL_RUNS, { referencedTable: 'by' }],
    ]);
    expect(filters('lesson_students')).toEqual([
      ['in', 'student_id', ['girl', 'other']],
      ['eq', 'by.teacher.gender', 'male'],
      ['in', 'by.status', [...OCCUPYING_LESSON_STATUSES]],
      ['gt', 'by.ends_at', NOW],
    ]);
  });

  it.each(['students', 'schedule_rule_students', 'lesson_students'])(
    'a teacher teaches a girl when one stands in %s',
    async (table) => {
      const found: FakeResult = { data: [{ id: 'girl', student_id: 'girl' }] };
      const empty = { students: [none], schedule_rule_students: [none], lesson_students: [none] };
      expect(await over({ ...empty, [table]: [found] }).repo.teachesGirl('m')).toBe(true);
      const nobody = { students: [none], schedule_rule_students: [none], lesson_students: [none] };
      expect(await over(nobody).repo.teachesGirl('m')).toBe(false);
    },
  );

  it('a girl with a man in her file and in her lessons is counted once', async () => {
    const girls = (...ids: string[]) => ({ data: ids.map((id) => ({ id })) });
    const { repo } = over({ students: [girls('a', 'b'), girls('b'), girls('c', 'a')] });
    expect(await repo.girlsTaughtByMen()).toEqual(['a', 'b', 'c']);
  });
});
