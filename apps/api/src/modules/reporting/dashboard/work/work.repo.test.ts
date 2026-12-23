import { describe, expect, it } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { PENDING_WINDOW_DAYS, WorkRepo } from './work.repo';

const NOW = new Date('2026-12-20T12:00:00Z');
const DAY = 86_400_000;

describe('WorkRepo.pendingReports', () => {
  it('only lessons that started in the last PENDING_WINDOW_DAYS (90) days', async () => {
    const fake = fakeDb({ lesson_students: [{ data: [] }] });
    await new WorkRepo(fake.db).pendingReports(NOW);
    expect(PENDING_WINDOW_DAYS).toBe(90);
    const since = new Date(NOW.getTime() - 90 * DAY).toISOString();
    const gte = fake.calls.filter((c) => c.method === 'gte').map((c) => c.args);
    expect(gte).toEqual([['lesson.starts_at', since]]);
    expect(fake.argsOf('lesson_students', 'lte')).toEqual(['lesson.starts_at', NOW.toISOString()]);
  });

  it('two loads at the same time (summary and queue) share one read', async () => {
    const row = { lesson_id: 'l1', student_id: 's1' };
    const fake = fakeDb({ lesson_students: [{ data: [row] }, { data: [row] }] });
    const repo = new WorkRepo(fake.db);
    const [a, b] = await Promise.all([repo.pendingReports(NOW), repo.pendingReports(NOW)]);
    expect(a).toEqual([row]);
    expect(b).toBe(a);
    expect(fake.trips).toEqual(['lesson_students']);
    await repo.pendingReports(NOW);
    expect(fake.trips).toEqual(['lesson_students', 'lesson_students']);
  });
});

describe('WorkRepo.taskSubjects', () => {
  it('reads the balances by student (the view filters by student cheaply), keeps the asked ones', async () => {
    const student = { id: 's1', code: 'AB-0001', name: 'طالب' };
    const fake = fakeDb({
      subscriptions: [{ data: [{ id: 'p2', student }] }],
      v_subscription_balance: [
        {
          data: [
            { subscription_id: 'p1', lessons_total: 8, lessons_used: 8 },
            { subscription_id: 'p2', lessons_total: 8, lessons_used: 3 },
          ],
        },
      ],
    });
    const got = await new WorkRepo(fake.db).taskSubjects(['p2', 'p2']);
    expect(got).toEqual([
      { id: 'p2', student, balance: { subscription_id: 'p2', lessons_total: 8, lessons_used: 3 } },
    ]);
    expect(fake.argsOf('v_subscription_balance', 'in')).toEqual(['student_id', ['s1']]);
  });

  it('no task about a package: nothing is read', async () => {
    const fake = fakeDb({});
    expect(await new WorkRepo(fake.db).taskSubjects([])).toEqual([]);
    expect(fake.trips).toEqual([]);
  });
});
