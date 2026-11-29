import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  STUDENT_ID,
  SUB_ID,
  subRow,
} from '@/modules/finance/subscriptions/money/tests/money.fakes';
import { resetMocks, type Mocks } from '@/modules/finance/subscriptions/tests/test-app';
import { stripeApp } from '@/modules/finance/stripe/testing/stripe-app.fakes';
import {
  linkRow,
  REQ,
  stripeDefaults,
  type StripeMocks,
} from '@/modules/finance/stripe/testing/stripe-mocks.fakes';

vi.hoisted(() => {
  process.env.FEATURE_STRIPE = 'test';
  process.env.API_PUBLIC_URL = 'https://api.test.example';
});

const BODY = {
  studentId: STUDENT_ID,
  subscriptionId: SUB_ID,
  pricing: { tier: 'weekly' },
  amount: 200,
  currency: 'SAR',
  clientRequestId: REQ,
};
const unpaid = (patch = {}) => subRow({ price: 200, package: '8', lessons_total: 8, ...patch });

describe('POST /sales/payment-links with subscriptionId: priced from the package itself', () => {
  let app: NestFastifyApplication;
  let m: Mocks;
  let s: StripeMocks;
  let call: Awaited<ReturnType<typeof stripeApp>>['call'];
  const create = (patch: object = {}) =>
    call({
      method: 'POST',
      url: '/sales/payment-links',
      token: 'salesA',
      body: { ...BODY, ...patch },
    });
  const refused = async (patch: object = {}) => {
    const res = await create(patch);
    expect(s.links.insert).not.toHaveBeenCalled();
    return [res.statusCode, res.json().code];
  };

  beforeAll(async () => ({ app, m, s, call } = await stripeApp()));
  afterAll(() => app.close());
  beforeEach(() => {
    resetMocks(m);
    stripeDefaults(s);
    m.subs.get.mockResolvedValue(unpaid());
    s.links.student.mockResolvedValue({ broughtBy: null, priced: [SUB_ID] });
    s.links.insert.mockImplementation(async (row: object) => linkRow(row));
  });

  it('the admin cap and the currency against the package’s own price and currency', async () => {
    vi.stubEnv('STRIPE_MAX_DISCOUNT_PCT', '10');
    const low = await create({ amount: 179 });
    expect([low.statusCode, low.json().code, low.json().min]).toEqual([
      400,
      'discount_too_large',
      180,
    ]);
    expect((await create({ amount: 180 })).statusCode).toBe(201);
    s.links.insert.mockClear();
    expect(await refused({ currency: 'USD' })).toEqual([400, 'currency_mismatch']);
    m.subs.get.mockResolvedValue(unpaid({ currency: 'EGP' }));
    expect(await refused({ currency: 'EGP' })).toEqual([400, 'currency_not_supported']);
  });

  it('a package in a currency the account cannot charge: 400, never converted', async () => {
    s.stripe.accounts.retrieveCurrent.mockResolvedValue({ id: 'acct_1', country: 'US' });
    const spec = { supported_payment_currencies: ['usd', 'sar'] };
    s.stripe.countrySpecs.retrieve.mockResolvedValue(spec);
    m.subs.get.mockResolvedValue(unpaid({ currency: 'OMR' }));
    expect(await refused({ currency: 'OMR' })).toEqual([400, 'currency_not_supported']);
  });
});
