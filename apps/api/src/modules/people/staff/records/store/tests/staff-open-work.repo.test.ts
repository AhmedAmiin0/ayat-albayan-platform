import { STAFF_OPEN_ITEMS } from '@ab/shared';
import { describe, expect, it } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { StaffOpenWorkRepo } from '@/modules/people/staff/records/store/staff-open-work.repo';
import { ID, person } from '@/modules/people/staff/records/tests/staff-records.rows';

const NOW = new Date('2026-12-22T09:00:00.000Z');
const LINKED = person({ teacher_id: ID.teacher, profile_id: ID.login });

const ask = (results: Parameters<typeof fakeDb>[0]) => {
  const fake = fakeDb(results);
  return { ...fake, repo: new StaffOpenWorkRepo(fake.db) };
};

describe('what is still open of somebody who leaves', () => {
  it('counts the current students and the lessons still to come', async () => {
    const { repo, calls } = ask({ students: [{ count: 6 }], lessons: [{ count: 14 }] });
    expect(await repo.count('students', LINKED, NOW)).toBe(6);
    expect(await repo.count('lessons', LINKED, NOW)).toBe(14);
    const of = (table: string) => calls.filter((c) => c.table === table).map((c) => c.args);
    expect(of('students')).toContainEqual(['teacher_id', ID.teacher]);
    expect(of('lessons')).toContainEqual(['status', ['scheduled', 'confirmed']]);
    expect(of('lessons')).toContainEqual(['starts_at', NOW.toISOString()]);
  });

  it('counts a login only while it is open', async () => {
    const { repo, calls } = ask({ profiles: [{ count: 1 }] });
    expect(await repo.count('login', LINKED, NOW)).toBe(1);
    expect(calls.map((c) => c.args)).toContainEqual(['disabled_at', null]);
  });

  it('counts the papers on file, neither deleted nor replaced', async () => {
    const { repo, calls } = ask({ staff_papers: [{ count: 3 }] });
    expect(await repo.count('papers', LINKED, NOW)).toBe(3);
    const cuts = calls.filter((c) => c.method === 'is').map((c) => c.args);
    expect(cuts).toEqual([
      ['deleted_at', null],
      ['replaced_by', null],
    ]);
  });

  it('counts the days off that are not over, and what is not paid on either side', async () => {
    const { repo, calls } = ask({
      teacher_time_off: [{ count: 1 }],
      teacher_payouts: [{ count: 2 }],
      assistant_statements: [{ count: 1 }],
    });
    expect(await repo.count('leave', LINKED, NOW)).toBe(1);
    expect(await repo.count('pay', LINKED, NOW)).toBe(3);
    expect(calls.filter((c) => c.method === 'neq').map((c) => c.args)).toEqual([
      ['status', 'paid'],
      ['status', 'paid'],
    ]);
  });

  it('asks nothing of a teacher or login the person does not have', async () => {
    const { repo, trips } = ask({});
    const linkless = STAFF_OPEN_ITEMS.filter((item) => item !== 'papers');
    for (const item of linkless) expect(await repo.count(item, person(), NOW)).toBe(0);
    expect(trips).toEqual([]);
  });
});
