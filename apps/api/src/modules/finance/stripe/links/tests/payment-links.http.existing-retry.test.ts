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

describe('POST /sales/payment-links with subscriptionId: a retry after the conversion', () => {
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

  let day = 0;
  /** The account's currencies are cached for a day: each case reads them anew. */
  const newDay = () => {
    const realNow = Date.now();
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(realNow + ++day * 2 * 86_400_000);
  };
  afterEach(() => vi.useRealTimers());
  const US = { supported_payment_currencies: ['usd', 'sar'] };
  const omr = () => unpaid({ price: 8, currency: 'OMR', price_source: { source: 'quote' } });

  it('a retry: the package is already SAR (converted from OMR), the body still OMR: no second conversion', async () => {
    newDay();
    s.stripe.accounts.retrieveCurrent.mockResolvedValue({ id: 'acct_1', country: 'US' });
    s.stripe.countrySpecs.retrieve.mockResolvedValue(US);
    const done = unpaid({
      price: 78,
      currency: 'SAR',
      price_source: { converted_from: { currency: 'OMR', price: 8 } },
    });
    m.subs.get.mockResolvedValue(done);
    const res = await create({ amount: 8, currency: 'OMR' });
    expect(res.statusCode).toBe(201);
    expect(m.subs.update).not.toHaveBeenCalled();
    expect(s.links.insert).toHaveBeenCalledWith(
      expect.objectContaining({ amount: 78, reference_price: 78, currency: 'SAR' }),
    );
  });

  it('a 10 % cap: 7.2 OMR on an 8 OMR package is refused on the first call and on the retry', async () => {
    newDay();
    vi.stubEnv('STRIPE_MAX_DISCOUNT_PCT', '10');
    s.stripe.accounts.retrieveCurrent.mockResolvedValue({ id: 'acct_1', country: 'US' });
    s.stripe.countrySpecs.retrieve.mockResolvedValue(US);
    m.subs.get.mockResolvedValue(omr());
    const first = await create({ amount: 7.2, currency: 'OMR' });
    expect([first.statusCode, first.json().code, first.json().min]).toEqual([
      400,
      'discount_too_large',
      70.2,
    ]);
    expect(m.subs.update).not.toHaveBeenCalled();
    const done = unpaid({
      price: 78,
      currency: 'SAR',
      price_source: { converted_from: { currency: 'OMR', price: 8 } },
    });
    m.subs.get.mockResolvedValue(done);
    expect(await refused({ amount: 7.2, currency: 'OMR' })).toEqual([400, 'discount_too_large']);
  });

  it('a payment recorded in between: 409 package_not_unpaid and the package is unchanged', async () => {
    newDay();
    s.stripe.accounts.retrieveCurrent.mockResolvedValue({ id: 'acct_1', country: 'US' });
    s.stripe.countrySpecs.retrieve.mockResolvedValue(US);
    m.subs.get.mockResolvedValue(omr());
    m.subs.hasPayments.mockResolvedValue(true);
    expect(await refused({ amount: 8, currency: 'OMR' })).toEqual([409, 'package_not_unpaid']);
    expect(m.subs.update).not.toHaveBeenCalled();
    m.subs.hasPayments.mockResolvedValue(false);
    m.subs.update.mockResolvedValue(null);
    expect(await refused({ amount: 8, currency: 'OMR' })).toEqual([409, 'package_not_unpaid']);
    expect(m.subs.update).toHaveBeenCalledWith(SUB_ID, expect.anything(), {
      status: 'unpaid',
      currency: 'OMR',
    });
  });
});
