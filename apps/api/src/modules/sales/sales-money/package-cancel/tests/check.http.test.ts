import { systemPermissionsOf } from '@ab/catalog';
import { SETTING_DEFAULTS } from '@ab/settings';
import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { PermissionResolver } from '@/common/auth/permissions';
import { SUB_ID, subRow } from '@/modules/finance/subscriptions/money/tests/money.fakes';
import { resetMocks, type Mocks } from '@/modules/finance/subscriptions/tests/test-app';
import { salesMoneyApp } from '@/modules/sales/sales-money/tests/sales-money.test-app';
import { salesDefaults } from '@/modules/sales/sales-money/tests/sales-money.fakes';

// The key is subscriptions.stop, never subscriptions.write.

const url = `/sales/packages/${SUB_ID}/cancel`;

describe('GET /sales/packages/:id/cancel', () => {
  let app: NestFastifyApplication;
  let m: Mocks;
  let call: Awaited<ReturnType<typeof salesMoneyApp>>['call'];

  beforeAll(async () => ({ app, m, call } = await salesMoneyApp()));
  afterAll(() => app.close());
  beforeEach(() => {
    resetMocks(m);
    salesDefaults(m);
    m.settings.all.mockResolvedValue(SETTING_DEFAULTS); // Ownership rule off: any student.
  });

  it('an unused package: block null; nothing written', async () => {
    const res = await call({ method: 'GET', url, token: 'salesB' });
    const answer = { subscriptionId: SUB_ID, block: null, lessons: 0 };
    expect([res.statusCode, res.json()]).toEqual([200, answer]);
    expect(m.cancels.cancel).not.toHaveBeenCalled();
  });

  it('booked lessons do not block: block null and the count it will cancel', async () => {
    m.cancels.lessonCounts.mockResolvedValue({ booked: 8, held: 0 });
    const res = await call({ method: 'GET', url, token: 'salesA' });
    const answer = { subscriptionId: SUB_ID, block: null, lessons: 8 };
    expect([res.statusCode, res.json()]).toEqual([200, answer]);
  });

  it('the POST’s refusal codes: has_lessons, has_payments, already_cancelled', async () => {
    const rows = [subRow(), subRow(), subRow({ status: 'cancelled' })];
    m.cancels.lessonCounts.mockResolvedValueOnce({ booked: 0, held: 1 });
    m.subs.paid.mockResolvedValueOnce(new Map()).mockResolvedValueOnce(new Map([[SUB_ID, 9]]));
    const codes: unknown[] = [];
    for (const row of rows) {
      m.subs.get.mockResolvedValueOnce(row);
      codes.push((await call({ method: 'GET', url, token: 'salesA' })).json().block);
    }
    expect(codes).toEqual(['has_lessons', 'has_payments', 'already_cancelled']);
  });

  it('the system admin holds the key too; a teacher never', async () => {
    expect((await call({ method: 'GET', url, token: 'admin' })).statusCode).toBe(200);
    for (const method of ['GET', 'POST'] as const) {
      expect((await call({ method, url, token: 'teacher' })).statusCode).toBe(403);
    }
  });

  it('the sales role never holds subscriptions.write: the admin route stays 403 for her', async () => {
    expect(systemPermissionsOf('sales')).toContain('subscriptions.stop');
    expect(systemPermissionsOf('sales')).not.toContain('subscriptions.write');
    const admin = `/subscriptions/${SUB_ID}/cancel`;
    expect((await call({ method: 'POST', url: admin, token: 'salesA' })).statusCode).toBe(403);
  });
});

describe('without subscriptions.stop (a role it was switched off for)', () => {
  const withoutStop: PermissionResolver = async (user) =>
    (user.role ? systemPermissionsOf(user.role) : []).filter((p) => p !== 'subscriptions.stop');
  let app: NestFastifyApplication;
  let m: Mocks;
  let call: Awaited<ReturnType<typeof salesMoneyApp>>['call'];

  beforeAll(async () => ({ app, m, call } = await salesMoneyApp(withoutStop)));
  afterAll(() => app.close());
  beforeEach(() => {
    resetMocks(m);
    salesDefaults(m);
    m.settings.all.mockResolvedValue(SETTING_DEFAULTS);
  });

  it('the POST is 403 and nothing is written; the check stays open to her own students', async () => {
    expect((await call({ method: 'POST', url, token: 'salesA' })).statusCode).toBe(403);
    expect(m.cancels.cancel).not.toHaveBeenCalled();
    expect((await call({ method: 'GET', url, token: 'teacher' })).statusCode).toBe(403);
    expect((await call({ method: 'GET', url, token: 'salesA' })).statusCode).toBe(200);
  });
});
