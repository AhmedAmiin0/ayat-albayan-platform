import { describe, expect, it } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { DashboardRepo } from './dashboard.repo';

// docs/65 DATA-6: a student flagged as a test record stays out of every dashboard total.

const REAL_ONLY = { method: 'eq', args: ['is_test', false] };

describe('DashboardRepo leaves test students out', () => {
  it('counts active students that are not flagged as tests', async () => {
    const { db, calls } = fakeDb({ students: [{ count: 3 }] });
    expect(await new DashboardRepo(db).activeStudents()).toBe(3);
    expect(calls).toContainEqual({ table: 'students', ...REAL_ONLY });
  });

  it('counts unpaid packages of real students only, through an inner join', async () => {
    const { db, calls, argsOf } = fakeDb({ subscriptions: [{ count: 1 }] });
    expect(await new DashboardRepo(db).unpaidSubscriptions()).toBe(1);
    expect(argsOf('subscriptions', 'select')?.[0]).toBe('id, student:students!inner(is_test)');
    expect(calls).toContainEqual({
      table: 'subscriptions',
      method: 'eq',
      args: ['student.is_test', false],
    });
  });

  it('reads the teacher load from real students only', async () => {
    const { db, calls } = fakeDb({ students: [{ data: [] }] });
    expect(await new DashboardRepo(db).loadStudents()).toEqual([]);
    expect(calls).toContainEqual({ table: 'students', ...REAL_ONLY });
  });

  it('still throws when the unpaid count fails', async () => {
    const { db } = fakeDb({ subscriptions: [{ error: { message: 'down' } }] });
    await expect(new DashboardRepo(db).unpaidSubscriptions()).rejects.toThrow(/down/);
  });
});
