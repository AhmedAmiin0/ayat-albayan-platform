import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { SUB_ID, subRow } from '@/modules/finance/subscriptions/money/tests/money.fakes';
import { resetMocks, SALES_A, type Mocks } from '@/modules/finance/subscriptions/tests/test-app';
import { salesMoneyApp } from '@/modules/sales/sales-money/tests/sales-money.test-app';
import { salesDefaults } from '@/modules/sales/sales-money/tests/sales-money.fakes';

// POST /sales/subscriptions/:id/cancel: her own student's package only, the admin's rules.

const url = `/sales/subscriptions/${SUB_ID}/cancel`;
const cancelled = subRow({ status: 'cancelled', cancelled_by: SALES_A.id });

describe('POST /sales/subscriptions/:id/cancel', () => {
  let app: NestFastifyApplication;
  let m: Mocks;
  let call: Awaited<ReturnType<typeof salesMoneyApp>>['call'];

  beforeAll(async () => ({ app, m, call } = await salesMoneyApp()));
  afterAll(() => app.close());
  beforeEach(() => {
    resetMocks(m);
    salesDefaults(m);
    m.subs.get.mockReset().mockResolvedValueOnce(subRow()).mockResolvedValue(cancelled);
    m.cancels.cancel.mockResolvedValue({ cancelled: [] });
  });

  it('her student: cancelled with her as the actor; her whitelisted view, never owed', async () => {
    const res = await call({ method: 'POST', url, token: 'salesA', body: { reason: 'أُنشئت بالخطأ' } });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toMatchObject({ id: SUB_ID, status: 'cancelled', due: 0 });
    expect(res.json()).not.toHaveProperty('notes');
    expect(m.cancels.cancel).toHaveBeenCalledWith(expect.objectContaining({ actorId: SALES_A.id, reason: 'أُنشئت بالخطأ' }));
  });

  it('booked lessons are cancelled with it and counted in her answer', async () => {
    m.cancels.lessonCounts.mockResolvedValue({ booked: 2, held: 0 });
    m.cancels.cancel.mockResolvedValue({ cancelled: ['l1', 'l2'] });
    const res = await call({ method: 'POST', url, token: 'salesA', body: { lessons: 2 } });
    expect([res.statusCode, res.json().cancelledLessons]).toEqual([200, 2]);
  });

  it('an old app sends no count: 409 has_lessons, nothing cancelled', async () => {
    m.cancels.lessonCounts.mockResolvedValue({ booked: 2, held: 0 });
    const res = await call({ method: 'POST', url, token: 'salesA' });
    expect([res.statusCode, res.json().code]).toEqual([409, 'has_lessons']);
    expect(m.cancels.cancel).not.toHaveBeenCalled();
  });

  it('another salesperson’s student → 403 not_your_student, nothing read or written past the package', async () => {
    const res = await call({ method: 'POST', url, token: 'salesB' });
    expect([res.statusCode, res.json().code]).toEqual([403, 'not_your_student']);
    expect(m.cancels.lessonCounts).not.toHaveBeenCalled();
    expect(m.cancels.cancel).not.toHaveBeenCalled();
  });

  it('an unknown package → 404 subscription_not_found', async () => {
    m.subs.get.mockReset().mockResolvedValue(null);
    const res = await call({ method: 'POST', url, token: 'salesA' });
    expect([res.statusCode, res.json().code]).toEqual([404, 'subscription_not_found']);
  });

  it('the admin rules hold for her: 409 has_payments', async () => {
    m.subs.paid.mockResolvedValue(new Map([[SUB_ID, 145]]));
    const res = await call({ method: 'POST', url, token: 'salesA' });
    expect([res.statusCode, res.json().code]).toEqual([409, 'has_payments']);
    expect(m.cancels.cancel).not.toHaveBeenCalled();
  });

  it('the admin and a teacher use the admin route (403 here)', async () => {
    for (const token of ['admin', 'teacher'] as const) expect((await call({ method: 'POST', url, token })).statusCode).toBe(403);
  });
});
