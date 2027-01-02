import { HttpException } from '@nestjs/common';
import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { WEEKLY_SA } from '@/modules/finance/subscriptions/money/tests/money.fakes';
import type { Mocks } from '@/modules/finance/subscriptions/tests/test-app';
import { stripeApp } from '@/modules/finance/stripe/testing/stripe-app.fakes';
import { FINISHED_ID } from '@/modules/finance/stripe/testing/renewal.fakes';
import { TOKEN, type StripeMocks } from '@/modules/finance/stripe/testing/stripe-mocks.fakes';
import { payWorld, type PayWorld } from './pay-world.fakes';

vi.hoisted(() => {
  process.env.FEATURE_STRIPE = 'test';
  process.env.API_PUBLIC_URL = 'https://api.test.example';
});
vi.mock('@/modules/finance/stripe/renewals/plan', async (load) => ({
  ...(await load<object>()),
  renewalInput: () => ({ tier: 'weekly', duration: 90, discount: 0 }),
}));

const PAGE = `https://api.test.example/pay/${TOKEN}`;
let app: NestFastifyApplication;
let m: Mocks;
let s: StripeMocks;
let w: PayWorld;
const payNow = async () => {
  const res = await app.inject({ method: 'GET', url: `/pay/${TOKEN}/checkout` });
  return [res.statusCode, res.headers.location];
};

beforeAll(async () => ({ app, m, s } = await stripeApp()));
afterAll(() => app.close());
beforeEach(() => {
  w = payWorld(m, s);
});

describe('«pay now» when the package cannot be built', () => {
  const told = [
    'payment_due',
    expect.objectContaining({ subject: `package_renewal:${FINISHED_ID}:pay_failed` }),
    [],
  ];

  const sells = (patch: object) => m.pricing.quote.mockResolvedValue({ ...WEEKLY_SA, ...patch });

  it.each([
    ['the price is refused', () => m.pricing.quote.mockRejectedValue(new HttpException('no', 400))],
    ['it is sold in another currency now', () => sells({ currency: 'USD' })],
    ['it has other lessons now', () => sells({ lessons: 5 })],
    ['its lessons have another length now', () => sells({ duration: 60 })],
  ])('%s: back to the page, and the assistant hears that the family tried', async (_why, given) => {
    given();
    expect(await payNow()).toEqual([303, PAGE]);
    expect(s.push.notifySales).toHaveBeenCalledWith(...told);
    expect([w.packages, w.link.status]).toEqual([[], 'open']);
  });

  it('any other error: back to the page without a notice, and the next press works', async () => {
    m.pricing.quote.mockRejectedValueOnce(new HttpException('fx_unavailable', 503));
    expect(await payNow()).toEqual([303, PAGE]);
    expect(s.push.notifySales).not.toHaveBeenCalled();
    expect(await payNow()).toEqual([303, 'https://stripe.test/cs_test_1']);
  });

  it('the finished package cannot be read: back to the page, and nothing is built', async () => {
    s.facts.of.mockResolvedValue(new Map());
    expect(await payNow()).toEqual([303, PAGE]);
    expect([w.packages, w.link.status]).toEqual([[], 'open']);
    expect(s.push.notifySales).not.toHaveBeenCalled();
  });
});
