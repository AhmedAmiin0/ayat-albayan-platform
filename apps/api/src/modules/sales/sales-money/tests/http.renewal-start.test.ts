import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import { salesSubscribeRoutes } from '@ab/shared';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  NOW,
  OPEN_ID,
  openRenewal,
  withCurrent,
} from '@/modules/finance/subscriptions/renewal-start/tests/renewal-start.fakes';
import { resetMocks, type Mocks } from '@/modules/finance/subscriptions/tests/test-app';
import { salesMoneyApp } from '@/modules/sales/sales-money/tests/sales-money.test-app';
import { CREATE, salesDefaults } from './sales-money.fakes';

const { method, path: url } = salesSubscribeRoutes.create;

describe('POST /sales/subscriptions: her renewal starts after the current package', () => {
  let app: NestFastifyApplication;
  let m: Mocks;
  let call: Awaited<ReturnType<typeof salesMoneyApp>>['call'];

  beforeAll(async () => ({ app, m, call } = await salesMoneyApp()));
  afterAll(() => app.close());
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(NOW);
    resetMocks(m);
    salesDefaults(m);
  });
  afterEach(() => vi.useRealTimers());

  it('the default day (no startsOn): the day after the current package’s last lesson, 0 used', async () => {
    withCurrent(m);
    expect((await call({ method, url, token: 'salesA', body: CREATE })).statusCode).toBe(201);
    expect(m.subs.insert).toHaveBeenCalledWith(
      expect.objectContaining({ starts_on: '2026-12-21', lessons_used_before: 0 }),
    );
  });

  it('a second save of the same renewal from a new screen: 409 with the open package', async () => {
    withCurrent(m, [openRenewal('2026-12-21')]);
    const res = await call({ method, url, token: 'salesA', body: CREATE });
    expect([res.statusCode, res.json().code, res.json().id]).toEqual([
      409,
      'duplicate_open_package',
      OPEN_ID,
    ]);
    expect(m.subs.insert).not.toHaveBeenCalled();
  });
});
