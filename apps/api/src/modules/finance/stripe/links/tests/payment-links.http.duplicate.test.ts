import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { STUDENT_ID, subRow, WEEKLY_SA } from '@/modules/finance/subscriptions/money/tests/money.fakes';
import { NOW, OPEN_ID, openRenewal, TODAY } from '@/modules/finance/subscriptions/renewal-start/tests/renewal-start.fakes';
import { resetMocks, type Mocks } from '@/modules/finance/subscriptions/tests/test-app';
import { stripeApp } from '@/modules/finance/stripe/testing/stripe-app.fakes';
import { REQ, stripeDefaults, type StripeMocks } from '@/modules/finance/stripe/testing/stripe-mocks.fakes';

vi.hoisted(() => {
  process.env.FEATURE_STRIPE = 'test';
  process.env.API_PUBLIC_URL = 'https://api.test.example';
});

const URL = '/sales/payment-links';
const body = (over: object = {}) => ({
  studentId: STUDENT_ID, pricing: { tier: 'weekly' }, amount: 290, currency: 'SAR', clientRequestId: REQ, ...over,
});

// AB-1092 (2026-11-29): her unpaid package had a booked course but no lesson held yet, so a second
// identical package is the server's «duplicate_open_package» (one open package per offer).
describe('POST /sales/payment-links with an unpaid package of the same offer already open', () => {
  let app: NestFastifyApplication;
  let m: Mocks;
  let s: StripeMocks;
  let call: Awaited<ReturnType<typeof stripeApp>>['call'];

  beforeAll(async () => ({ app, m, s, call } = await stripeApp()));
  afterAll(() => app.close());
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(NOW);
    resetMocks(m);
    stripeDefaults(s);
    m.subs.studentForQuote.mockResolvedValue({ id: STUDENT_ID, country: 'SA' });
    m.pricing.quote.mockResolvedValue(WEEKLY_SA);
    m.subs.insert.mockResolvedValue(subRow());
    m.subs.get.mockResolvedValue(subRow());
    m.subs.forStudent.mockResolvedValue([openRenewal(TODAY)]);
  });
  afterEach(() => vi.useRealTimers());

  it('409 duplicate_open_package with the open package id; no package, no link', async () => {
    const res = await call({ method: 'POST', url: URL, token: 'salesA', body: body() });
    expect([res.statusCode, res.json().code, res.json().id]).toEqual([409, 'duplicate_open_package', OPEN_ID]);
    expect(m.subs.insert).not.toHaveBeenCalled();
    expect(s.links.insert).not.toHaveBeenCalled();
  });

  it('another offer (a different lesson count) is a new package, not a duplicate', async () => {
    m.pricing.quote.mockResolvedValue({ ...WEEKLY_SA, lessons: WEEKLY_SA.lessons + 4 });
    const res = await call({ method: 'POST', url: URL, token: 'salesA', body: body() });
    expect(res.statusCode).toBe(201);
  });
});
