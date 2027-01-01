import { describe, expect, it } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { DashboardRepo } from './dashboard.repo';
import { WorkRepo } from './work/work.repo';

const W = { from: new Date('2026-09-30T21:00:00.000Z'), to: new Date('2026-10-07T21:00:00.000Z') };
const NOW = new Date('2026-10-02T09:00:00.000Z');

describe('DashboardRepo (counts from statuses)', () => {
  it('unpaid packages, open tasks and active students are status counts; a DB error throws', async () => {
    const { db, calls } = fakeDb({ subscriptions: [{ count: 2 }], admin_tasks: [{ count: null }], students: [{ error: { message: 'boom' } }] });
    const q = new DashboardRepo(db);
    expect(await q.unpaidSubscriptions()).toBe(2);
    expect(await q.openTasks()).toBe(0);
    expect(calls).toContainEqual({ table: 'admin_tasks', method: 'is', args: ['done_at', null] });
    await expect(q.activeStudents()).rejects.toThrow(/boom/);
  });

  it('«مشترك» counts status active only (pending_renewal / expired are not مشترك)', async () => {
    const { db, calls } = fakeDb({ students: [{ count: 4 }] });
    expect(await new DashboardRepo(db).activeStudents()).toBe(4);
    expect(calls).toContainEqual({ table: 'students', method: 'eq', args: ['status', 'active'] });
  });

  it('leads are the ones created in the window; load students are current (CURRENT_STUDENT_STATUSES, owner 2026-10-15) with a teacher', async () => {
    const { db, calls } = fakeDb({ leads: [{ data: [] }], students: [{ data: [] }] });
    const q = new DashboardRepo(db);
    await q.leads(W);
    await q.loadStudents();
    expect(calls).toContainEqual({ table: 'leads', method: 'gte', args: ['created_at', W.from.toISOString()] });
    expect(calls).toContainEqual({ table: 'students', method: 'in', args: ['status', ['new', 'trial', 'pending_subscription', 'active', 'pending_renewal', 'expired']] });
    expect(calls).toContainEqual({ table: 'students', method: 'not', args: ['teacher_id', 'is', null] });
  });
});

describe('DashboardRepo.lessons', () => {
  it('reads what each lesson counts on, beside its status and teacher', async () => {
    const { db, calls } = fakeDb({ lessons: [{ data: [] }] });
    await new DashboardRepo(db).lessons(W);
    const select = String(calls.find((c) => c.method === 'select')?.args[0]);
    expect(select).toMatch(/^id, status, teacher_id, .*lessons_rule_id_fkey\(counted_on\)$/);
  });
});

describe('WorkRepo', () => {
  it('pending reports: started, reportable, and no SUBMITTED report (anti-join)', async () => {
    const { db, calls } = fakeDb({ lesson_students: [{ data: [] }] });
    await new WorkRepo(db).pendingReports(NOW);
    expect(calls).toContainEqual({ table: 'lesson_students', method: 'lte', args: ['lesson.starts_at', NOW.toISOString()] });
    expect(calls).toContainEqual({ table: 'lesson_students', method: 'eq', args: ['lesson_reports.status', 'submitted'] });
    expect(calls).toContainEqual({ table: 'lesson_students', method: 'is', args: ['lesson_reports', null] });
    const statuses = calls.find((c) => c.method === 'in')?.args[1];
    expect(statuses).toEqual(['scheduled', 'confirmed', 'completed', 'late', 'excused', 'no_show']);
  });

  it('task subjects join the balance view; no ids → no query', async () => {
    const { db } = fakeDb({
      subscriptions: [{ data: [{ id: 'sub1', student: { id: 's1', code: 'AB-0183', name: 'سهيلة' } }] }],
      v_subscription_balance: [{ data: [{ subscription_id: 'sub1', lessons_total: 4, lessons_used: 3 }] }],
    });
    const q = new WorkRepo(db);
    expect(await q.taskSubjects([])).toEqual([]);
    expect(await q.taskSubjects(['sub1'])).toEqual([
      { id: 'sub1', student: { id: 's1', code: 'AB-0183', name: 'سهيلة' }, balance: { subscription_id: 'sub1', lessons_total: 4, lessons_used: 3 } },
    ]);
  });
});
