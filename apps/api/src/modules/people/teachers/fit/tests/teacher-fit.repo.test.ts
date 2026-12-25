import { OCCUPYING_LESSON_STATUSES } from '@ab/schedule';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { IN_CHUNK, MAX_ROWS } from '@/common/db/read-all';
import { fakeDb, type FakeResult } from '@/common/db/testing/fake-db';
import { TeacherFitRepo } from '@/modules/people/teachers/fit/teacher-fit.repo';

const NOW = '2027-01-04T09:00:00.000Z';
/** A pause moves the last day on, so a paused rule runs whatever its last day says. */
const STILL_RUNS = 'status.eq.paused,ends_on.is.null,ends_on.gte.2027-01-04';
const PAGING = ['select', 'limit', 'order', 'range'];
const none: FakeResult = { data: [] };
const by = (student_id: string, teacher_id: string) => ({ student_id, by: { teacher_id } });

function over(results: Record<string, FakeResult[]>) {
  const fake = fakeDb(results);
  const filters = (table: string) =>
    fake.calls
      .filter((c) => c.table === table && !PAGING.includes(c.method))
      .map((c) => [c.method, ...c.args]);
  return { ...fake, filters, repo: new TeacherFitRepo(fake.db) };
}

describe('TeacherFitRepo', () => {
  beforeEach(() => vi.useFakeTimers({ now: new Date(NOW), toFake: ['Date'] }));
  afterEach(() => vi.useRealTimers());

  it('a teacher who is gone has no gender; nobody asked costs no query', async () => {
    const { repo, trips, argsOf } = over({ teachers: [{ data: [{ id: 'm', gender: 'male' }] }] });
    expect(await repo.genders(['m', 'x'])).toEqual(new Map([['m', 'male']]));
    expect(argsOf('teachers', 'in')).toEqual(['id', ['m', 'x']]);
    expect([await repo.genders([]), await repo.students([])]).toEqual([new Map(), []]);
    expect(await repo.plannedMen([])).toEqual(new Map());
    expect(trips).toEqual(['teachers']);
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

  it('asks for girls of this teacher who have not left, whose rule runs or whose lesson is ahead', async () => {
    const { repo, filters } = over({
      students: [none],
      schedule_rule_students: [none],
      lesson_students: [none],
    });
    await repo.teachesGirl('m');
    expect(filters('students')).toEqual([
      ['eq', 'teacher_id', 'm'],
      ['eq', 'gender', 'female'],
      ['neq', 'status', 'churned'],
    ]);
    const girlOfHis = [
      ['eq', 'student.gender', 'female'],
      ['eq', 'by.teacher_id', 'm'],
    ];
    expect(filters('schedule_rule_students')).toEqual([
      ...girlOfHis,
      ['neq', 'by.status', 'ended'],
      ['or', STILL_RUNS, { referencedTable: 'by' }],
    ]);
    expect(filters('lesson_students')).toEqual([
      ...girlOfHis,
      ['in', 'by.status', [...OCCUPYING_LESSON_STATUSES]],
      ['gt', 'by.ends_at', NOW],
    ]);
  });

  it('names only the men who are asked for, when some are', async () => {
    const { repo, filters } = over({ schedule_rule_students: [none], lesson_students: [none] });
    await repo.plannedMen(['girl'], ['a', 'b']);
    for (const table of ['schedule_rule_students', 'lesson_students']) {
      expect(filters(table)).toContainEqual(['in', 'by.teacher_id', ['a', 'b']]);
    }
  });

  it('reads on past the most rows of one answer, in an order without ties', async () => {
    const full = Array.from({ length: MAX_ROWS }, () => by('girl', 'a'));
    const { repo, calls } = over({
      schedule_rule_students: [none],
      lesson_students: [{ data: full }, { data: [by('girl', 'late')] }],
    });
    expect(await repo.plannedMen(['girl'])).toEqual(new Map([['girl', ['a', 'late']]]));
    const paged = (table: string) =>
      calls
        .filter((c) => c.table === table && ['order', 'range'].includes(c.method))
        .map((c) => c.args);
    expect(paged('lesson_students')).toEqual([
      ...[['student_id'], ['lesson_id'], [0, MAX_ROWS - 1]],
      ...[['student_id'], ['lesson_id'], [MAX_ROWS, 2 * MAX_ROWS - 1]],
    ]);
    const firstPage = [['student_id'], ['rule_id'], [0, MAX_ROWS - 1]];
    expect(paged('schedule_rule_students')).toEqual(firstPage);
  });

  it('asks for a large group in parts, as the ids stand in the address', async () => {
    const ids = Array.from({ length: IN_CHUNK + 1 }, (_, i) => `s${i}`);
    const twice = [none, none];
    const { repo, trips } = over({
      ...{ students: [{ data: [{ id: 's0' }] }, { data: [{ id: 's100' }] }] },
      ...{ schedule_rule_students: [...twice], lesson_students: [...twice] },
    });
    expect((await repo.students(ids)).map((s) => s.id)).toEqual(['s0', 's100']);
    await repo.plannedMen(ids);
    const [students, rules, lessons] = ['students', 'schedule_rule_students', 'lesson_students'];
    expect(trips.toSorted()).toEqual([lessons, lessons, rules, rules, students, students]);
  });
});
