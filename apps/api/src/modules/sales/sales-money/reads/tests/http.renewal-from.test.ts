import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  STUDENT_ID,
  SUB_ID,
  subRow,
} from '@/modules/finance/subscriptions/money/tests/money.fakes';
import { resetMocks, type Mocks } from '@/modules/finance/subscriptions/tests/test-app';
import { salesMoneyApp } from '@/modules/sales/sales-money/tests/sales-money.test-app';
import { salesDefaults } from '@/modules/sales/sales-money/tests/sales-money.fakes';

const URL = '/sales/money/family?phone=%2B966551110000';
const balance = (remaining: number) => ({
  subscription_id: SUB_ID,
  student_id: STUDENT_ID,
  lessons_total: 4,
  lessons_used: 4 - remaining,
  remaining,
  is_last: true,
  ended_at: null,
  projected_end_at: '2026-12-20T15:00:00Z',
});

describe('GET /sales/money/family: renewal_from, the day a renewal may start on', () => {
  let app: NestFastifyApplication;
  let m: Mocks;
  let call: Awaited<ReturnType<typeof salesMoneyApp>>['call'];
  const family = async () =>
    (await call({ method: 'GET', url: URL, token: 'salesA' })).json().students;

  beforeAll(async () => ({ app, m, call } = await salesMoneyApp()));
  afterAll(() => app.close());
  beforeEach(() => {
    resetMocks(m);
    salesDefaults(m);
    m.family.studentsOfPhone.mockResolvedValue([
      { id: STUDENT_ID, code: 'AB-0183', name: 'سهيلة', status: 'active', teacher_id: null },
    ]);
    m.subs.forStudent.mockResolvedValue([subRow({ status: 'active' })]);
  });

  it('a package with lessons left: the academy day after its last lesson', async () => {
    m.balances.forSubscriptions.mockResolvedValue(new Map([[SUB_ID, balance(2)]]));
    expect((await family())[0].renewal_from).toBe('2026-12-21');
  });

  it('an unpaid package still unused is current too: a new one is its renewal', async () => {
    m.subs.forStudent.mockResolvedValue([subRow({ status: 'unpaid' })]);
    m.balances.forSubscriptions.mockResolvedValue(new Map([[SUB_ID, balance(4)]]));
    expect((await family())[0].renewal_from).toBe('2026-12-21');
  });

  it('a used-up package is over: null, a new package is not a renewal', async () => {
    m.balances.forSubscriptions.mockResolvedValue(new Map([[SUB_ID, balance(0)]]));
    expect((await family())[0].renewal_from).toBeNull();
  });

  it('no package at all: null', async () => {
    m.subs.forStudent.mockResolvedValue([]);
    expect((await family())[0].renewal_from).toBeNull();
  });
});
