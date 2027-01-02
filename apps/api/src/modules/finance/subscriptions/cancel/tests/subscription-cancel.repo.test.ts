import { describe, expect, it, vi } from 'vitest';
import type { Db } from '@/common/db/db.module';
import { fakeDb } from '@/common/db/testing/fake-db';
import { SubscriptionCancelRepo } from '@/modules/finance/subscriptions/cancel/subscription-cancel.repo';

function chain(result: unknown) {
  const q: Record<string, ReturnType<typeof vi.fn>> = {};
  for (const k of ['select', 'eq', 'neq', 'not', 'update', 'gt', 'gte', 'or', 'in', 'order', 'is', 'overlaps']) q[k] = vi.fn(() => q);
  q.maybeSingle = vi.fn(async () => result);
  return Object.assign(q, {
    then: (ok: (v: unknown) => unknown) => Promise.resolve(result).then(ok),
  });
}

const write = { id: 's1', actorId: 'a1', reason: null };

describe('SubscriptionCancelRepo', () => {
  it('lessonCounts: booked = open future ones; held = every other lesson not cancelled', async () => {
    const open = chain({ count: 10, error: null });
    const booked = chain({ count: 8, error: null });
    const queries = [open, booked];
    const db = { from: vi.fn(() => queries.shift()) } as unknown as Db;
    const now = new Date('2026-11-29T15:00:00Z');
    expect(await new SubscriptionCancelRepo(db).lessonCounts('s1', now)).toEqual({ booked: 8, held: 2 });
    expect(open.eq).toHaveBeenCalledWith('rule.subscription_id', 's1');
    expect(open.not).toHaveBeenCalledWith('status', 'in', '(cancelled_by_teacher,cancelled_by_admin,rescheduled)');
    expect(booked.in).toHaveBeenCalledWith('status', ['scheduled', 'confirmed']);
    expect(booked.gte).toHaveBeenCalledWith('starts_at', '2026-11-29T15:00:00.000Z');
  });

  it('laterCommission: a later live priced package (created_at, id) with a commission row', async () => {
    const later = chain({ data: [{ id: 'b' }], error: null });
    const commissions = chain({ count: 1, error: null });
    const db = { from: vi.fn((t: string) => (t === 'subscriptions' ? later : commissions)) } as unknown as Db;
    const a = { id: 'a', studentId: 'st', createdAt: '2026-10-28T09:00:00Z' };
    expect(await new SubscriptionCancelRepo(db).laterCommission(a)).toBe(true);
    expect(later.eq).toHaveBeenCalledWith('student_id', 'st');
    expect(later.gt).toHaveBeenCalledWith('price', 0);
    expect(later.neq).toHaveBeenCalledWith('status', 'cancelled');
    expect(later.gte).toHaveBeenCalledWith('created_at', '2026-10-28T09:00:00Z');
    expect(later.or).toHaveBeenCalledWith('created_at.gt."2026-10-28T09:00:00Z",id.gt.a');
    expect(commissions.in).toHaveBeenCalledWith('subscription_id', ['b']);
    const none = { from: vi.fn(() => chain({ data: [], error: null })) } as unknown as Db;
    expect(await new SubscriptionCancelRepo(none).laterCommission(a)).toBe(false);
  });

  it('pausedRules: an open pause listing a rule of the package, whatever its status', async () => {
    const rules = chain({ data: [{ id: 'r1' }], error: null });
    const pauses = chain({ count: 1, error: null });
    const db = { from: vi.fn((t: string) => (t === 'schedule_rules' ? rules : pauses)) } as unknown as Db;
    expect(await new SubscriptionCancelRepo(db).pausedRules({ id: 's1', studentId: 'st' })).toBe(true);
    expect(rules.eq).toHaveBeenCalledWith('subscription_id', 's1');
    expect(pauses.eq).toHaveBeenCalledWith('student_id', 'st');
    expect(pauses.is).toHaveBeenCalledWith('resumed_at', null);
    expect(pauses.overlaps).toHaveBeenCalledWith('rule_ids', ['r1']);
    const none = { from: vi.fn(() => chain({ data: [], error: null })) } as unknown as Db;
    expect(await new SubscriptionCancelRepo(none).pausedRules({ id: 's1', studentId: 'st' })).toBe(false);
  });

  it('cancel calls cancel_unused_package once and answers the cancelled lesson ids', async () => {
    const rpc = vi.fn(async () => ({ data: { cancelled_lessons: ['l1', 'l2'], ended_rules: ['r1'] }, error: null }));
    const out = await new SubscriptionCancelRepo({ rpc } as unknown as Db).cancel(write);
    expect(out).toEqual({ block: null, cancelled: ['l1', 'l2'] });
    expect(rpc).toHaveBeenCalledWith('cancel_unused_package', {
      p: { subscription_id: 's1', actor: 'a1', reason: null },
    });
  });

  it('the function and the DB guard refusals → the 409 block, nothing cancelled', async () => {
    const refuse = async (code: string, message: string) => {
      const rpc = vi.fn(async () => ({ data: null, error: { code, message } }));
      return new SubscriptionCancelRepo({ rpc } as unknown as Db).cancel(write);
    };
    expect(await refuse('P0001', 'already_cancelled')).toEqual({ block: 'already_cancelled' });
    expect(await refuse('23514', 'has_payments: subscription s1')).toEqual({ block: 'has_payments' });
    expect(await refuse('23514', 'has_lessons: subscription s1')).toEqual({ block: 'has_lessons' });
    expect(await refuse('23514', 'has_commission: subscription s1')).toEqual({ block: 'has_commission' });
  });

  it('course_unattributed is a 409 and an unknown package a 404; other errors stay 500', async () => {
    const fail = (code: string, message: string) =>
      new SubscriptionCancelRepo({
        rpc: vi.fn(async () => ({ data: null, error: { code, message } })),
      } as unknown as Db).cancel(write);
    await expect(fail('P0001', 'course_unattributed')).rejects.toMatchObject({ status: 409 });
    await expect(fail('P0001', 'subscription_not_found')).rejects.toMatchObject({ status: 404 });
    await expect(fail('XX000', 'boom')).rejects.toThrow('db error');
  });
});

describe('SubscriptionCancelRepo.tie (R-SCH-14)', () => {
  it('asks whether a cancel would take a shared course along, and names the student', async () => {
    const tie = { student_id: 's2', starts_at: '2027-02-01T14:00:00+00:00' };
    const t = fakeDb({ 'rpc:course_tie': [{ data: tie }], students: [{ data: { name: 'ليان' } }] });
    expect(await new SubscriptionCancelRepo(t.db).tie('s1')).toEqual({
      student: 'ليان',
      startsAt: '2027-02-01T14:00:00.000Z',
    });
    const asked = { p_subscription: 's1', p_flow: 'cancel' };
    expect(t.argsOf('rpc:course_tie', 'rpc')).toEqual([asked]);
  });
});
