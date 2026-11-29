import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  STUDENT_ID,
  SUB_ID,
  subRow,
} from '@/modules/finance/subscriptions/money/tests/money.fakes';
import { resetMocks, SALES_A, type Mocks } from '@/modules/finance/subscriptions/tests/test-app';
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

const URL = '/sales/payment-links/for-package';
const body = { subscriptionId: SUB_ID, clientRequestId: REQ };
const US_SPEC = { supported_payment_currencies: ['usd', 'sar', 'aed', 'qar', 'eur'] };
let day = 0;

// AB-1092 (2026-11-29): the package exists and is unpaid; the card link must charge that package.
describe('POST /sales/payment-links/for-package', () => {
  let app: NestFastifyApplication;
  let m: Mocks;
  let s: StripeMocks;
  let call: Awaited<ReturnType<typeof stripeApp>>['call'];

  beforeAll(async () => ({ app, m, s, call } = await stripeApp()));
  afterAll(() => app.close());
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(Date.parse('2026-11-29T14:14:00Z') + ++day * 2 * 86_400_000);
    resetMocks(m);
    stripeDefaults(s);
    s.stripe.accounts.retrieveCurrent.mockResolvedValue({ id: 'acct_1', country: 'US' });
    s.stripe.countrySpecs.retrieve.mockResolvedValue(US_SPEC);
    m.subs.get.mockResolvedValue(subRow());
    m.sales.ownership.mockResolvedValue({
      leadIds: [],
      guardianIds: [],
      studentIds: [STUDENT_ID],
      phones: [],
    });
    s.links.student.mockResolvedValue({ broughtBy: null, priced: [SUB_ID] });
  });
  afterEach(() => vi.useRealTimers());

  it('an unpaid SAR package: one link at the package price, no new package', async () => {
    const res = await call({ method: 'POST', url: URL, token: 'salesA', body });
    expect(res.statusCode).toBe(201);
    expect(m.subs.insert).not.toHaveBeenCalled();
    expect(m.subs.update).not.toHaveBeenCalled();
    expect(s.links.insert).toHaveBeenCalledWith(
      expect.objectContaining({
        subscription_id: SUB_ID,
        student_id: STUDENT_ID,
        amount: 145,
        reference_price: 145,
        currency: 'SAR',
        lessons: 4,
        duration: 90,
        kind: 'new',
        owns_package: false,
        created_by: SALES_A.id,
        client_request_id: REQ,
      }),
    );
  });

  it('a student with another priced package: the link is a renewal', async () => {
    s.links.student.mockResolvedValue({ broughtBy: null, priced: ['other', SUB_ID] });
    await call({ method: 'POST', url: URL, token: 'salesA', body });
    expect(s.links.insert).toHaveBeenCalledWith(expect.objectContaining({ kind: 'renewal' }));
  });

  it('an OMR package the account cannot charge: package and link converted to SAR, source kept', async () => {
    const omr = subRow({ price: 8, currency: 'OMR', price_source: { source: 'quote' } });
    const sar = subRow({ price: 78, currency: 'SAR' });
    m.subs.get.mockResolvedValueOnce(omr).mockResolvedValueOnce(omr).mockResolvedValue(sar);
    m.subs.update.mockResolvedValue(sar);
    const res = await call({ method: 'POST', url: URL, token: 'salesA', body });
    expect(res.statusCode).toBe(201);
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
    );
    expect(s.links.insert).toHaveBeenCalledWith(
      expect.objectContaining({ amount: 78, currency: 'SAR' }),
    );
  });

  it('a package in a currency with no peg the account cannot charge: 400 currency_not_supported', async () => {
    s.stripe.countrySpecs.retrieve.mockResolvedValue({ supported_payment_currencies: ['usd'] });
    m.subs.get.mockResolvedValue(subRow({ currency: 'AED' }));
    const res = await call({ method: 'POST', url: URL, token: 'salesA', body });
    expect([res.statusCode, res.json().code]).toEqual([400, 'currency_not_supported']);
    expect(s.links.insert).not.toHaveBeenCalled();
  });
});
