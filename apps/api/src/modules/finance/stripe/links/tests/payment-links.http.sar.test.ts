import type { QuoteResponse } from '@ab/money';
import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { STUDENT_ID, subRow, WEEKLY_SA } from '@/modules/finance/subscriptions/money/tests/money.fakes';
import { resetMocks, type Mocks } from '@/modules/finance/subscriptions/tests/test-app';
import { stripeApp } from '@/modules/finance/stripe/testing/stripe-app.fakes';
import { REQ, stripeDefaults, type StripeMocks } from '@/modules/finance/stripe/testing/stripe-mocks.fakes';

vi.hoisted(() => {
  process.env.FEATURE_STRIPE = 'test';
  process.env.API_PUBLIC_URL = 'https://api.test.example';
});

const URL = '/sales/payment-links';
const PRICING = { tier: 'weekly' };
const OMR: QuoteResponse = { ...WEEKLY_SA, currency: 'OMR', country: 'OM', price: 10, discount: 20, afterDiscount: 8 };
const body = (amount: number, currency: string) => ({
  studentId: STUDENT_ID, pricing: PRICING, amount, currency, clientRequestId: REQ,
});
const US_SPEC = { supported_payment_currencies: ['usd', 'sar', 'aed', 'qar', 'eur'] };
let day = 0;

// The academy's Stripe account is a US one: it cannot charge OMR, so an OMR link is charged in SAR.
describe('POST /sales/payment-links: a currency the account cannot charge is charged in SAR', () => {
  let app: NestFastifyApplication;
  let m: Mocks;
  let s: StripeMocks;
  let call: Awaited<ReturnType<typeof stripeApp>>['call'];

  beforeAll(async () => ({ app, m, s, call } = await stripeApp()));
  afterAll(() => app.close());
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(Date.parse('2026-11-29T14:14:00Z') + ++day * 2 * 86_400_000); // past the day cache
    resetMocks(m);
    stripeDefaults(s);
    s.stripe.accounts.retrieveCurrent.mockResolvedValue({ id: 'acct_1', country: 'US' });
    s.stripe.countrySpecs.retrieve.mockResolvedValue(US_SPEC);
    m.subs.studentForQuote.mockResolvedValue({ id: STUDENT_ID, country: 'OM' });
    m.pricing.quote.mockResolvedValue(OMR);
    m.subs.insert.mockResolvedValue(subRow({ price: 78, currency: 'SAR' }));
    m.subs.get.mockResolvedValue(subRow({ price: 78, currency: 'SAR' }));
  });
  afterEach(() => vi.useRealTimers());

  it('the quote shows SAR 78 for an agreed 8 OMR, and says it was converted', async () => {
    const res = await call({ method: 'POST', url: `${URL}/quote`, token: 'salesA', body: { studentId: STUDENT_ID, pricing: PRICING } });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toMatchObject({ quote: { currency: 'SAR', afterDiscount: 78 }, converted_from: 'OMR' });
  });

  it('create with the SAR amount of the quote: the package and the link in SAR 78, the OMR quote kept', async () => {
    const res = await call({ method: 'POST', url: URL, token: 'salesA', body: body(78, 'SAR') });
    expect(res.statusCode).toBe(201);
    expect(m.subs.insert).toHaveBeenCalledWith(expect.objectContaining({
      currency: 'SAR', price: 78, fx_rate: null,
      price_source: expect.objectContaining({ currency: 'SAR', converted_from: expect.objectContaining({ currency: 'OMR', quote: OMR }) }),
    }));
    expect(s.links.insert).toHaveBeenCalledWith(expect.objectContaining({ currency: 'SAR', amount: 78 }));
  });

  it('the package stores the discount as the percent it was sold with, never as riyals', async () => {
    const sold = { ...OMR, price: 11, total: 11, discount: 10, afterDiscount: 10 };
    m.pricing.quote.mockResolvedValue(sold);
    const res = await call({ method: 'POST', url: URL, token: 'salesA', body: body(98, 'SAR') });
    expect(res.statusCode).toBe(201);
    const price_source = expect.objectContaining({ discount: 10 });
    const stored = expect.objectContaining({ price: 98, price_source });
    expect(m.subs.insert).toHaveBeenCalledWith(stored);
  });

  it('create with the agreed 8 OMR of an open sheet: converted to SAR 78', async () => {
    const res = await call({ method: 'POST', url: URL, token: 'salesA', body: body(8, 'OMR') });
    expect(res.statusCode).toBe(201);
    expect(s.links.insert).toHaveBeenCalledWith(expect.objectContaining({ currency: 'SAR', amount: 78 }));
  });

  it('any other currency than the quote’s two is 400 currency_mismatch', async () => {
    const res = await call({ method: 'POST', url: URL, token: 'salesA', body: body(78, 'USD') });
    expect([res.statusCode, res.json().code, res.json().currency]).toEqual([400, 'currency_mismatch', 'SAR']);
    expect(m.subs.insert).not.toHaveBeenCalled();
  });

  it('a supported currency is unchanged (AED, SAR, USD)', async () => {
    for (const currency of ['AED', 'SAR', 'USD'] as const) {
      m.pricing.quote.mockResolvedValue({ ...OMR, currency, afterDiscount: 125 });
      m.subs.insert.mockResolvedValue(subRow({ price: 125, currency }));
      m.subs.get.mockResolvedValue(subRow({ price: 125, currency }));
      const res = await call({ method: 'POST', url: URL, token: 'salesA', body: body(125, currency) });
      expect(res.statusCode).toBe(201);
      const linked = expect.objectContaining({ currency, amount: 125 });
      expect(s.links.insert).toHaveBeenLastCalledWith(linked);
    }
    const q = await call({ method: 'POST', url: `${URL}/quote`, token: 'salesA', body: { studentId: STUDENT_ID, pricing: PRICING } });
    expect(q.json()).toMatchObject({ quote: { currency: 'USD', afterDiscount: 125 }, converted_from: null });
  });

  it('an account whose country spec lists OMR keeps the OMR link', async () => {
    s.stripe.countrySpecs.retrieve.mockResolvedValue({ supported_payment_currencies: ['omr', 'sar'] });
    m.subs.insert.mockResolvedValue(subRow({ price: 8, currency: 'OMR' }));
    m.subs.get.mockResolvedValue(subRow({ price: 8, currency: 'OMR' }));
    const res = await call({ method: 'POST', url: URL, token: 'salesA', body: body(8, 'OMR') });
    expect(res.statusCode).toBe(201);
    expect(s.links.insert).toHaveBeenCalledWith(expect.objectContaining({ currency: 'OMR', amount: 8 }));
  });

  it('when the country spec cannot be read the fallback set applies: OMR is still SAR 78', async () => {
    s.stripe.countrySpecs.retrieve.mockRejectedValue(new Error('permission_error'));
    const q = await call({ method: 'POST', url: `${URL}/quote`, token: 'salesA', body: { studentId: STUDENT_ID, pricing: PRICING } });
    expect(q.json()).toMatchObject({ quote: { currency: 'SAR', afterDiscount: 78 }, converted_from: 'OMR' });
    const res = await call({ method: 'POST', url: URL, token: 'salesA', body: body(78, 'SAR') });
    expect(res.statusCode).toBe(201);
  });

  it('KWD the account cannot charge is converted at 1 KWD = 3.2531 USD', async () => {
    m.pricing.quote.mockResolvedValue({ ...OMR, currency: 'KWD', afterDiscount: 10 });
    s.stripe.countrySpecs.retrieve.mockResolvedValue({ supported_payment_currencies: ['usd', 'sar'] });
    const q = await call({ method: 'POST', url: `${URL}/quote`, token: 'salesA', body: { studentId: STUDENT_ID, pricing: PRICING } });
    expect(q.json()).toMatchObject({ quote: { currency: 'SAR', afterDiscount: 122 }, converted_from: 'KWD' });
  });
});
