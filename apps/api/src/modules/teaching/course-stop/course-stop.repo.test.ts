import { describe, expect, it, vi } from 'vitest';
import type { Db } from '@/common/db/db.module';
import { fakeDb } from '@/common/db/testing/fake-db';
import { CourseStopRepo } from './course-stop.repo';

function chain(result: unknown) {
  const q: Record<string, ReturnType<typeof vi.fn>> = {};
  for (const k of ['select', 'eq', 'order', 'in', 'not']) q[k] = vi.fn(() => q);
  q.maybeSingle = vi.fn(async () => result);
  return Object.assign(q, {
    then: (ok: (v: unknown) => unknown) => Promise.resolve(result).then(ok),
  });
}
const repoOf = (q: ReturnType<typeof chain>, rpc = vi.fn()) =>
  new CourseStopRepo({ from: vi.fn(() => q), rpc } as unknown as Db);
const NOW = new Date('2026-10-30T09:00:00Z');
const CALL = {
  subscriptionId: 's1',
  studentId: 'st1',
  requestId: 'req',
  actorId: 'a1',
  reason: 'سفر',
  owed: { amount: 75, choice: 'attended' },
};
const ROW = {
  cancelled_lessons: ['l1'],
  ended_rules: ['r1'],
  student_status: 'churned',
  stopped_at: '2026-10-30T09:00:00+00:00',
  replayed: false,
  status: 'cancelled',
};
const failing = (error: { code: string; message: string }) =>
  vi.fn(async () => ({ data: null, error }));

describe('CourseStopRepo', () => {
  it("subscription: 404 for an unknown package or another student's", async () => {
    const row = { id: 's1', student_id: 'st1' };
    expect(await repoOf(chain({ data: row, error: null })).subscription('s1', 'st1')).toEqual(row);
    for (const [data, student] of [[row, 'st2'], [null, 'st1']] as const)
      await expect(repoOf(chain({ data, error: null })).subscription('s1', student)).rejects.toThrow(
        'subscription_not_found',
      );
  });

  it('standIns: of the lessons that went, those somebody stands in for', async () => {
    const lesson = { id: 'l1', starts_at: 'x', teacher_id: 't2', stand_in_for: 't1' };
    const q = chain({ data: [lesson], error: null });
    expect(await repoOf(q).standIns(['l1', 'l2'])).toEqual([lesson]);
    expect(q.in).toHaveBeenCalledWith('id', ['l1', 'l2']);
    expect(q.not).toHaveBeenCalledWith('stand_in_for', 'is', null);
  });

  it('plan: course_stop_plan at now, parsed', async () => {
    const plan = { rule_ids: ['r1'], lessons: [{ id: 'l1', status: 'scheduled' }], unattributed: false };
    const rpc = vi.fn(async () => ({ data: plan, error: null }));
    expect(await repoOf(chain({}), rpc).plan('s1', NOW)).toEqual(plan);
    expect(rpc).toHaveBeenCalledWith('course_stop_plan', { p_subscription: 's1', p_at: NOW.toISOString() });
  });

  it('paid: payments minus refunds in the package currency', async () => {
    const rows = [
      { amount: 200, kind: 'payment', currency: 'SAR' },
      { amount: 50, kind: 'refund', currency: 'SAR' },
      { amount: 30, kind: 'payment', currency: 'USD' },
    ];
    const sub = { id: 's1', currency: 'SAR' };
    expect(await repoOf(chain({ data: rows, error: null })).paid(sub)).toBe(150);
  });

  it('stop: one stop_course call carrying the clientRequestId; its answer parsed', async () => {
    const rpc = vi.fn(async () => ({ data: ROW, error: null }));
    expect(await repoOf(chain({}), rpc).stop(CALL)).toEqual({
      cancelled_lessons: ['l1'],
      ended_rules: ['r1'],
      student_status: 'churned',
      stopped_at: ROW.stopped_at,
      replayed: false,
    });
    expect(rpc).toHaveBeenCalledWith('stop_course', {
      p: {
        subscription_id: 's1',
        student_id: 'st1',
        client_request_id: 'req',
        actor: 'a1',
        reason: 'سفر',
        owed_amount: 75,
        owed_choice: 'attended',
      },
    });
  });

  it.each([
    { message: 'subscription_not_found', code: 'P0001', expected: 'subscription_not_found', status: 404 },
    { message: 'already_cancelled', code: 'P0001', expected: 'already_cancelled', status: 409 },
    { message: 'course_unattributed', code: 'P0001', expected: 'course_unattributed', status: 409 },
    { message: 'stop_mismatch', code: 'P0001', expected: 'stop_mismatch', status: 409 },
    { message: 'has_future_lessons: s1', code: '23514', expected: 'has_future_lessons', status: 409 },
  ])('stop: $message → $status', async ({ message, code, expected, status }) => {
    const err = await repoOf(chain({}), failing({ code, message }))
      .stop(CALL)
      .catch((e: unknown) => e);
    expect(err).toMatchObject({ status });
    expect(JSON.stringify(err)).toContain(expected);
  });
});

describe('CourseStopRepo.tie', () => {
  it('the student who shares the course, named from the plan; null while nobody does', async () => {
    const { db } = fakeDb({ students: [{ data: { name: 'ليان' } }] });
    const tie = { student_id: 's2', starts_at: '2027-02-01T14:00:00+00:00' };
    expect(await new CourseStopRepo(db).tie({ tie })).toEqual({
      student: 'ليان',
      startsAt: '2027-02-01T14:00:00.000Z',
    });
    expect(await new CourseStopRepo(db).tie({ tie: null })).toBeNull();
  });
});
