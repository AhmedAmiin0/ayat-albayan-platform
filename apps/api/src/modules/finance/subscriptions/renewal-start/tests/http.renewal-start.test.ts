import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import { subscriptionRoutes } from '@ab/shared';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  STUDENT_ID,
  subRow,
  WEEKLY_SA,
} from '@/modules/finance/subscriptions/money/tests/money.fakes';
import { moneyApp, resetMocks, type Mocks } from '@/modules/finance/subscriptions/tests/test-app';
import { CURRENT, CURRENT_ID, NOW, TODAY, withCurrent } from './renewal-start.fakes';

const REQUEST = '00000000-0000-4000-8000-0000000000b1';
const { method, path: url } = subscriptionRoutes.create;
const renew = (over: object = {}) => ({
  studentId: STUDENT_ID,
  startsOn: TODAY,
  pricing: { tier: 'weekly' },
  clientRequestId: REQUEST,
  ...over,
});

describe('POST /subscriptions: the server decides a renewal’s first day', () => {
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

  it('no current package: the day sent is stored, nothing used before', async () => {
    expect((await call({ method, url, body: renew() })).statusCode).toBe(201);
    expect(m.subs.insert).toHaveBeenCalledWith(
      expect.objectContaining({ starts_on: TODAY, lessons_used_before: 0 }),
    );
  });

  it('the default day of a renewal is the day after the current package’s last lesson', async () => {
    withCurrent(m);
    expect((await call({ method, url, body: renew() })).statusCode).toBe(201);
    expect(m.subs.insert).toHaveBeenCalledWith(
      expect.objectContaining({ starts_on: '2026-12-21', lessons_used_before: 0 }),
    );
  });

  it('the old package’s start is refused: 400 renewal_overlaps_current with the first allowed day', async () => {
    withCurrent(m);
    const res = await call({ method, url, body: renew({ startsOn: CURRENT.starts_on }) });
    expect([res.statusCode, res.json()]).toEqual([
      400,
      expect.objectContaining({ code: 'renewal_overlaps_current', from: '2026-12-21' }),
    ]);
    expect(m.subs.insert).not.toHaveBeenCalled();
  });

  it('no lesson projected: the course’s last rule day is the end', async () => {
    withCurrent(m);
    m.balances.forSubscriptions.mockResolvedValue(new Map());
    m.balances.courseEnds.mockResolvedValue(new Map([[CURRENT_ID, '2027-01-05']]));
    expect((await call({ method, url, body: renew() })).statusCode).toBe(201);
    expect(m.subs.insert).toHaveBeenCalledWith(
      expect.objectContaining({ starts_on: '2027-01-06' }),
    );
  });

  it('a renewal never carries lessons used before: 400 used_before_on_renewal', async () => {
    withCurrent(m);
    m.balances.courseEnds.mockResolvedValue(new Map());
    m.balances.forSubscriptions.mockResolvedValue(new Map());
    m.subs.forStudent.mockResolvedValue([{ ...CURRENT, starts_on: '2026-11-01' }]);
    const res = await call({
      method,
      url,
      body: renew({ startsOn: '2026-11-20', lessonsUsedBefore: 2 }),
    });
    expect([res.statusCode, res.json().code]).toEqual([400, 'used_before_on_renewal']);
    expect(m.subs.insert).not.toHaveBeenCalled();
  });
});
