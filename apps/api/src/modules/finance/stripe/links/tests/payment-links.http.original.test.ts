import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  STUDENT_ID,
  SUB_ID,
  subRow,
  WEEKLY_SA,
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
  pricing: { tier: 'weekly' },
  amount: 11,
  currency: 'OMR',
  clientRequestId: REQ,
};
const US = { supported_payment_currencies: ['usd', 'sar'] };
const ALL = { supported_payment_currencies: ['usd', 'sar', 'qar', 'omr'] };

describe('a link converted to SAR keeps what the family was quoted', () => {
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
  const inserted = () => s.links.insert.mock.calls[0]?.[0];

  let day = 0;
  const newDay = (spec = US) => {
    const realNow = Date.now();
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(realNow + ++day * 2 * 86_400_000);
    s.stripe.accounts.retrieveCurrent.mockResolvedValue({ id: 'acct_1', country: 'US' });
    s.stripe.countrySpecs.retrieve.mockResolvedValue(spec);
  };

  beforeAll(async () => ({ app, m, s, call } = await stripeApp()));
  afterAll(() => app.close());
  afterEach(() => vi.useRealTimers());
  beforeEach(() => {
    resetMocks(m);
    stripeDefaults(s);
    s.links.insert.mockImplementation(async (row: object) => linkRow(row));
    m.subs.studentForQuote.mockResolvedValue({ id: STUDENT_ID, country: 'OM' });
    m.pricing.quote.mockResolvedValue({ ...WEEKLY_SA, currency: 'OMR', afterDiscount: 11 });
    m.subs.insert.mockResolvedValue(subRow({ price: 107, currency: 'SAR' }));
    m.subs.get.mockResolvedValue(subRow({ price: 107, currency: 'SAR' }));
  });

  it('a new package: 11 OMR is charged as 107 SAR and the link keeps 11 OMR', async () => {
    newDay();
    expect((await create()).statusCode).toBe(201);
    expect(inserted()).toMatchObject({ amount: 107, currency: 'SAR' });
    expect(inserted()).toMatchObject({ original_amount: 11, original_currency: 'OMR' });
  });

  it('the quote answers the calculator price in the original currency', async () => {
    newDay();
    const res = await call({
      method: 'POST',
      url: '/sales/payment-links/quote',
      token: 'salesA',
      body: { studentId: STUDENT_ID, pricing: BODY.pricing },
    });
    expect(res.json()).toMatchObject({
      converted_from: 'OMR',
      original: { amount: 11, currency: 'OMR' },
    });
  });

  it('a discounted agreed amount keeps the agreed original, not the calculator price', async () => {
    newDay();
    expect((await create({ amount: 10 })).statusCode).toBe(201);
    expect(inserted()).toMatchObject({ original_amount: 10, original_currency: 'OMR' });
  });

  it('an existing package: the link keeps the agreed original', async () => {
    newDay();
    const omr = subRow({ price: 11, currency: 'OMR', price_source: { source: 'quote' } });
    const price_source = { converted_from: { currency: 'OMR', price: 11, usd_per_unit: 2.6008 } };
    const sar = subRow({ price: 107, currency: 'SAR', price_source });
    m.subs.get.mockResolvedValueOnce(omr).mockResolvedValueOnce(omr).mockResolvedValue(sar);
    m.subs.update.mockResolvedValue(sar);
    s.links.student.mockResolvedValue({ broughtBy: null, priced: [SUB_ID] });
    expect((await create({ subscriptionId: SUB_ID })).statusCode).toBe(201);
    expect(inserted()).toMatchObject({ original_amount: 11, original_currency: 'OMR' });
  });

  it.each(['SAR', 'QAR', 'USD'])('a link in %s answers no original', async (currency) => {
    newDay(ALL);
    m.pricing.quote.mockResolvedValue({ ...WEEKLY_SA, currency });
    m.subs.insert.mockResolvedValue(subRow({ price: 125, currency }));
    m.subs.get.mockResolvedValue(subRow({ price: 125, currency }));
    expect((await create({ amount: 125, currency })).statusCode).toBe(201);
    expect(inserted()).toMatchObject({ original_amount: null, original_currency: null });
  });
});
