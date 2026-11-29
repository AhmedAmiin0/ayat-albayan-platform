import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetMocks, type Mocks } from '@/modules/finance/subscriptions/tests/test-app';
import { stripeApp } from '@/modules/finance/stripe/testing/stripe-app.fakes';
import {
  linkRow,
  stripeDefaults,
  TOKEN,
  type StripeMocks,
} from '@/modules/finance/stripe/testing/stripe-mocks.fakes';

vi.hoisted(() => {
  process.env.FEATURE_STRIPE = 'test';
  process.env.API_PUBLIC_URL = 'https://api.test.example';
});

const OMR_SOURCE = { converted_from: { currency: 'OMR', price: 11, usd_per_unit: 2.6008 } };

describe('the views of a converted link: staff list and GET /pay/:token', () => {
  let app: NestFastifyApplication;
  let m: Mocks;
  let s: StripeMocks;
  let call: Awaited<ReturnType<typeof stripeApp>>['call'];
  const original = { amount: 11, currency: 'OMR' };
  const stored = linkRow({ amount: 107, original_amount: 11, original_currency: 'OMR' });
  const old = (price_source: object, amount = 107) =>
    linkRow({ amount, subscription: { price_source: price_source as never } });
  const pay = async () => {
    const res = await app.inject({
      method: 'GET',
      url: `/pay/${TOKEN}`,
      headers: { accept: 'application/json' },
    });
    return res.json().original;
  };
  const listed = async () => {
    const res = await call({ method: 'GET', url: '/sales/payment-links', token: 'salesA' });
    return res.json()[0].original;
  };

  beforeAll(async () => ({ app, m, s, call } = await stripeApp()));
  afterAll(() => app.close());
  beforeEach(() => {
    resetMocks(m);
    stripeDefaults(s);
  });

  it('a stored original is answered on the staff view and on the public page', async () => {
    s.links.byToken.mockResolvedValue(stored);
    s.links.list.mockResolvedValue([stored]);
    expect([await pay(), await listed()]).toEqual([original, original]);
  });

  it('a link made before it was stored: derived from its converted package, exactly', async () => {
    s.links.byToken.mockResolvedValue(old(OMR_SOURCE));
    expect(await pay()).toEqual(original);
  });

  it('a link whose charge is not the package equivalent (a discount) is never guessed', async () => {
    s.links.byToken.mockResolvedValue(old(OMR_SOURCE, 90));
    expect(await pay()).toBeNull();
  });

  it('a link in its own currency answers null', async () => {
    s.links.byToken.mockResolvedValue(linkRow());
    expect(await pay()).toBeNull();
  });
});
