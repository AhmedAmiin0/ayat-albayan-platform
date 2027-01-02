import { describe, expect, it } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { CourseDueRepo } from '@/modules/finance/subscriptions/course-due/course-due.repo';

const NOW = new Date('2026-11-06T12:00:00.000Z');
const row = (id: string, rules: { id: string }[] = []) => ({
  id,
  student_id: `st-${id}`,
  created_by: 's1',
  package: '8' as const,
  lessons_total: 8,
  rules,
  draft: null as { subscription_id: string } | null,
  student: { name: 'سهيلة', guardian: { phone_e164: '+966500000000' } },
});

describe('CourseDueRepo (owner 2026-11-06)', () => {
  it('unbooked: the package with no rule of its own; null once booked or unknown', async () => {
    const t = fakeDb({
      subscriptions: [{ data: row('a') }, { data: row('b', [{ id: 'r' }]) }, { data: null }],
      schedule_rule_students: [{ data: [] }],
    });
    const repo = new CourseDueRepo(t.db);
    expect(await repo.unbooked('a')).toEqual({ subscriptionId: 'a', studentId: 'st-a', student: 'سهيلة', phone: '+966500000000', soldBy: 's1', package: '8', lessonsTotal: 8 });
    expect(await repo.unbooked('b')).toBeNull();
    expect(await repo.unbooked('x')).toBeNull();
  });

  it('unbooked: a package with a draft (days picked before the payment) is not told to book', async () => {
    const t = fakeDb({ subscriptions: [{ data: { ...row('a'), draft: { subscription_id: 'a' } } }] });
    expect(await new CourseDueRepo(t.db).unbooked('a', NOW)).toBeNull();
  });

  it('package: whom a draft clash concerns, booked or not; null when unknown', async () => {
    const t = fakeDb({ subscriptions: [{ data: row('a', [{ id: 'r' }]) }, { data: null }] });
    const repo = new CourseDueRepo(t.db);
    expect((await repo.package('a'))?.studentId).toBe('st-a');
    expect(await repo.package('x')).toBeNull();
  });

  it('unbooked: a student on a running imported course is not told to book', async () => {
    const legacy = { starts_on: '2026-01-01', ends_on: null, package: '8', status: 'active', subscription_id: null };
    const t = fakeDb({
      subscriptions: [{ data: row('a') }],
      schedule_rule_students: [{ data: [{ student_id: 'st-a', rule: legacy }] }],
    });
    expect(await new CourseDueRepo(t.db).unbooked('a', NOW)).toBeNull();
  });

  it("unbooked: a student on another family's running weekly lessons is not told to book", async () => {
    const rule = { starts_on: '2026-01-01', ends_on: null, package: '8', status: 'active' };
    const on = (owner: string) => ({
      subscriptions: [{ data: row('a') }],
      schedule_rule_students: [
        { data: [{ student_id: 'st-a', rule: { ...rule, sub: { student_id: owner } } }] },
      ],
    });
    expect(await new CourseDueRepo(fakeDb(on('st-other')).db).unbooked('a', NOW)).toBeNull();
    // Days of the student's own earlier package say nothing about the new one.
    expect(await new CourseDueRepo(fakeDb(on('st-a')).db).unbooked('a', NOW)).not.toBeNull();
  });

  it('a free place on weekly lessons uses no package: only counted ones are read', async () => {
    const t = fakeDb({ subscriptions: [{ data: row('a') }], schedule_rule_students: [{ data: [] }] });
    expect(await new CourseDueRepo(t.db).unbooked('a', NOW)).not.toBeNull();
    expect(t.argsOf('schedule_rule_students', 'eq')).toEqual(['counted', true]);
  });

  it('overdue: active 2 h+ (latest activation), no course, not on a running imported course', async () => {
    const t = fakeDb({
      audit_log: [{ data: [
        { entity_id: 'a', at: '2026-11-06T08:00:00.000Z' },
        { entity_id: 'b', at: '2026-11-06T08:00:00.000Z' },
        { entity_id: 'c', at: '2026-11-06T08:00:00.000Z' },
        { entity_id: 'fresh', at: '2026-11-06T11:00:00.000Z' },
      ] }],
      subscriptions: [{ data: [row('a'), row('b', [{ id: 'r' }]), row('c')] }],
      schedule_rule_students: [{ data: [
        { student_id: 'st-c', rule: { starts_on: '2026-01-01', ends_on: null, package: '8', status: 'active', subscription_id: null } },
      ] }],
    });
    const due = await new CourseDueRepo(t.db).overdue(NOW);
    expect(due.map((p) => p.subscriptionId)).toEqual(['a']);
    expect(t.argsOf('subscriptions', 'in')).toEqual(['id', ['a', 'b', 'c']]);
    expect(t.argsOf('subscriptions', 'eq')).toEqual(['status', 'active']);
    expect(t.argsOf('audit_log', 'gte')).toEqual(['at', '2026-10-30T12:00:00.000Z']);
  });

  it('overdue: nothing activated → no package read', async () => {
    const t = fakeDb({ audit_log: [{ data: [] }] });
    expect(await new CourseDueRepo(t.db).overdue(NOW)).toEqual([]);
    expect(t.argsOf('subscriptions', 'in')).toBeUndefined();
  });

  it('legacy: a PAUSED imported course counts too (the wizard would answer course_exists)', async () => {
    const paused = { starts_on: '2026-01-01', ends_on: null, package: '8', status: 'paused', subscription_id: null };
    const t = fakeDb({
      subscriptions: [{ data: row('a') }],
      schedule_rule_students: [{ data: [{ student_id: 'st-a', rule: paused }] }],
    });
    expect(await new CourseDueRepo(t.db).unbooked('a', NOW)).toBeNull();
    const statuses = { table: 'schedule_rule_students', method: 'in', args: ['rule.status', ['active', 'paused']] };
    expect(t.calls).toContainEqual(expect.objectContaining(statuses));
  });
});
