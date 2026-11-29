import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import { subscriptionRoutes } from '@ab/shared';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  STUDENT_ID,
  subRow,
  WEEKLY_SA,
} from '@/modules/finance/subscriptions/money/tests/money.fakes';
import { moneyApp, resetMocks, type Mocks } from '@/modules/finance/subscriptions/tests/test-app';
import { NOW, OPEN_ID, openRenewal, TODAY, withCurrent } from './renewal-start.fakes';

const REQUEST = '00000000-0000-4000-8000-0000000000b2';
const { method, path: url } = subscriptionRoutes.create;
const renew = (over: object = {}) => ({
  studentId: STUDENT_ID,
  startsOn: TODAY,
  pricing: { tier: 'weekly' },
  clientRequestId: REQUEST,
  ...over,
});

describe('POST /subscriptions: one open package per offer, one row per form', () => {
  let app: NestFastifyApplication;
  let m: Mocks;
  let call: Awaited<ReturnType<typeof moneyApp>>['call'];

  beforeAll(async () => ({ app, m, call } = await moneyApp()));
  afterAll(() => app.close());
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(NOW);
    resetMocks(m);
    m.subs.studentForQuote.mockResolvedValue({ id: STUDENT_ID, country: 'SA' });
    m.pricing.quote.mockResolvedValue(WEEKLY_SA);
    m.subs.insert.mockResolvedValue(subRow());
    m.subs.get.mockResolvedValue(subRow());
  });
  afterEach(() => vi.useRealTimers());

  it('the same renewal saved again (another form): 409 duplicate_open_package with the open id', async () => {
    withCurrent(m, [openRenewal('2026-12-21')]);
    const res = await call({ method, url, body: renew() });
    expect([res.statusCode, res.json()]).toEqual([
      409,
      expect.objectContaining({ code: 'duplicate_open_package', id: OPEN_ID }),
    ]);
    expect(m.subs.insert).not.toHaveBeenCalled();
  });

  it('a different price is still the same open package: 409', async () => {
    withCurrent(m, [openRenewal('2026-12-21')]);
    const res = await call({ method, url, body: renew({ customPrice: 120 }) });
    expect([res.statusCode, res.json().id]).toEqual([409, OPEN_ID]);
  });

  it('the same clientRequestId twice: one row, the second call replays it before any check', async () => {
    withCurrent(m);
    expect((await call({ method, url, body: renew() })).statusCode).toBe(201);
    m.subs.byRequest.mockResolvedValue(subRow());
    withCurrent(m, [openRenewal('2026-12-21')]);
    const again = await call({ method, url, body: renew() });
    expect(again.statusCode).toBe(201);
    expect(m.subs.insert).toHaveBeenCalledTimes(1);
  });
});
