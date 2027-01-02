import { Logger } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { seatsLeftOut } from '@/common/db/testing/seats-left-out';
import { SalesRosterRepo } from '@/modules/sales/sales/academy/sales-roster.repo';

const IDS = ['s1', 's2'];
const W = { from: new Date('2026-10-01T00:00:00Z'), to: new Date('2026-10-27T10:00:00Z') };
const rows = (n: number) => Array.from({ length: n }, () => ({ student_id: 's1' }));

describe('SalesRosterRepo (whitelisted, one read per kind for the page)', () => {
  it('rules: the page\'s active rules, never a link or subscription', async () => {
    const f = fakeDb({ schedule_rule_students: [{ data: [] }] });
    await new SalesRosterRepo(f.db).rules(IDS);
    const select = String(f.argsOf('schedule_rule_students', 'select')?.[0]);
    expect(select).toContain('rule:schedule_rules!inner(id, byday, start_time_local, tz');
    expect(select).not.toMatch(/meeting|subscription|created_by/);
    expect(f.argsOf('schedule_rule_students', 'in')).toEqual(['student_id', IDS]);
    expect(f.argsOf('schedule_rule_students', 'eq')).toEqual(['rule.status', 'active']);
  });

  it('packages: every one, newest first, paged, size / status / dates only (never a price)', async () => {
    const f = fakeDb({ subscriptions: [{ data: [] }] });
    await new SalesRosterRepo(f.db).packages(IDS);
    const select = String(f.argsOf('subscriptions', 'select')?.[0]);
    expect(select).toBe('id, student_id, package, status, starts_on, renews_on, lessons_total, created_at');
    expect(select).not.toMatch(/price|currency|fx_|note/);
    expect(f.argsOf('subscriptions', 'in')).toEqual(['student_id', IDS]);
    const orders = f.calls.filter((c) => c.method === 'order').map((c) => c.args[0]);
    expect(orders).toEqual(['starts_on', 'created_at', 'id']);
    expect(f.argsOf('subscriptions', 'range')).toEqual([0, 999]);
  });

  it('balances: used (lessons_used_before in), left and the end of the given packages', async () => {
    const f = fakeDb({ v_subscription_balance: [{ data: [] }] });
    await new SalesRosterRepo(f.db).balances(['sub1']);
    expect(f.argsOf('v_subscription_balance', 'select')).toEqual([
      'subscription_id, lessons_used, remaining, ended_at, projected_end_at',
    ]);
    expect(f.argsOf('v_subscription_balance', 'in')).toEqual(['subscription_id', ['sub1']]);
  });

  it('lessons: [from, to) for the page, read in pages of 1000 until a short one', async () => {
    const f = fakeDb({ lesson_students: [{ data: rows(1000) }, { data: rows(3) }] });
    const out = await new SalesRosterRepo(f.db).lessons(IDS, W);
    expect(out).toHaveLength(1003);
    expect(f.trips).toEqual(['lesson_students', 'lesson_students']);
    const select = String(f.argsOf('lesson_students', 'select')?.[0]);
    expect(select).toMatch(/^student_id, attendance, lesson:lessons!inner\(starts_at, status, /);
    expect(select).toContain(
      'everybody:lesson_students(student_id, attendance, student:students(guardian_id))',
    );
    expect(select).not.toMatch(/meeting|link|price/);
    expect(seatsLeftOut(f, 'lesson_students', 'lesson.')).toBe(true);
    expect(f.argsOf('lesson_students', 'gte')).toEqual(['lesson.starts_at', W.from.toISOString()]);
    expect(f.argsOf('lesson_students', 'lt')).toEqual(['lesson.starts_at', W.to.toISOString()]);
    const ranges = f.calls.filter((c) => c.method === 'range').map((c) => c.args);
    expect(ranges).toEqual([[0, 999], [1000, 1999]]);
  });

  it('lessons: stops at 10 pages and warns (a count, never an id) instead of undercounting silently', async () => {
    const warn = vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
    const f = fakeDb({ lesson_students: Array.from({ length: 10 }, () => ({ data: rows(1000) })) });
    expect(await new SalesRosterRepo(f.db).lessons(IDS, W)).toHaveLength(10_000);
    expect(f.trips).toHaveLength(10);
    expect(warn).toHaveBeenCalledWith('roster lessons: capped at 10000 rows, the rest not counted');
    warn.mockRestore();
  });

  it('no student: no read at all', async () => {
    const f = fakeDb({});
    const repo = new SalesRosterRepo(f.db);
    const out = [
      await repo.rules([]),
      await repo.packages([]),
      await repo.lessons([], W),
      await repo.balances([]),
    ];
    expect(out).toEqual([[], [], [], []]);
    expect(f.trips).toEqual([]);
  });

  it('a database error becomes an error', async () => {
    const f = fakeDb({ subscriptions: [{ error: { message: 'boom' } }] });
    await expect(new SalesRosterRepo(f.db).packages(IDS)).rejects.toThrow(/boom/);
  });
});
