import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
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

  let day = 0;
  /**
   * The account's currencies are cached for a day: each case reads them anew. The days count from
   * the real clock, which stamped the cache in the first case; a fixed date falls behind it.
   */
  const newDay = () => {
    const realNow = Date.now();
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(realNow + ++day * 2 * 86_400_000);
  };
  afterEach(() => vi.useRealTimers());
  const US = { supported_payment_currencies: ['usd', 'sar'] };
  const omr = () => unpaid({ price: 8, currency: 'OMR', price_source: { source: 'quote' } });

  it('an OMR package the account cannot charge: package and link become SAR, source kept', async () => {
    newDay();
    s.stripe.accounts.retrieveCurrent.mockResolvedValue({ id: 'acct_1', country: 'US' });
    s.stripe.countrySpecs.retrieve.mockResolvedValue(US);
    const sar = unpaid({ price: 78, currency: 'SAR' });
    m.subs.get.mockResolvedValueOnce(omr()).mockResolvedValueOnce(omr()).mockResolvedValue(sar);
    m.subs.update.mockResolvedValue(sar);
    const res = await create({ amount: 8, currency: 'OMR' });
    expect(res.statusCode).toBe(201);
    expect(m.subs.insert).not.toHaveBeenCalled();
    expect(m.subs.update).toHaveBeenCalledWith(
      SUB_ID,
      expect.objectContaining({
        price: 78,
        currency: 'SAR',
        fx_rate: null,
        price_source: expect.objectContaining({
          converted_from: expect.objectContaining({ currency: 'OMR', price: 8 }),
        }),
      }),
      { status: 'unpaid', currency: 'OMR' },
    );
    expect(s.links.insert).toHaveBeenCalledWith(
      expect.objectContaining({ amount: 78, reference_price: 78, currency: 'SAR' }),
    );
  });

  it('a package currency with no peg the account cannot charge: 400, nothing changed', async () => {
    newDay();
    s.stripe.accounts.retrieveCurrent.mockResolvedValue({ id: 'acct_1', country: 'US' });
    s.stripe.countrySpecs.retrieve.mockResolvedValue(US);
    m.subs.get.mockResolvedValue(unpaid({ currency: 'AED' }));
    expect(await refused({ currency: 'AED' })).toEqual([400, 'currency_not_supported']);
    expect(m.subs.update).not.toHaveBeenCalled();
  });

  it('another seller’s student: 403 not_your_student; nothing is converted or written', async () => {
    m.sales.ownership.mockResolvedValue({
      leadIds: [],
      guardianIds: [],
      studentIds: [],
      phones: [],
    });
    const res = await call({
      method: 'POST',
      url: '/sales/payment-links',
      token: 'salesB',
      body: BODY,
    });
    expect([res.statusCode, res.json().code]).toEqual([403, 'not_your_student']);
    expect(s.links.insert).not.toHaveBeenCalled();
    expect(m.subs.update).not.toHaveBeenCalled();
  });
});
