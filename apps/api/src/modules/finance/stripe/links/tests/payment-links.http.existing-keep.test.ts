import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  STUDENT_ID,
  SUB_ID,
  subRow,
  WEEKLY_SA,
} from '@/modules/finance/subscriptions/money/tests/money.fakes';
import { ADMIN, resetMocks, type Mocks } from '@/modules/finance/subscriptions/tests/test-app';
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

const FORM = '7c000000-0000-4000-8000-000000000004';
const OLDER = '7c000000-0000-4000-8000-000000000005';
const QUOTE = { studentId: STUDENT_ID, pricing: { tier: 'weekly' } };
const BODY = { ...QUOTE, amount: 125, currency: 'SAR', clientRequestId: REQ };
const unpaid = subRow({ price: 200, package: '8', lessons_total: 8, starts_on: '2026-11-20' });

describe('a link on an existing package: listed by the quote, and its package outlives the link', () => {
  let app: NestFastifyApplication;
  let m: Mocks;
  let s: StripeMocks;
  let call: Awaited<ReturnType<typeof stripeApp>>['call'];
  const post = (url: string, body?: object) =>
    call({ method: 'POST', url, token: 'salesA', ...(body ? { body } : {}) });

  beforeAll(async () => ({ app, m, s, call } = await stripeApp()));
  afterAll(() => app.close());
  beforeEach(() => {
    resetMocks(m);
    stripeDefaults(s);
    m.subs.studentForQuote.mockResolvedValue({ id: STUDENT_ID, country: 'SA' });
    m.pricing.quote.mockResolvedValue(WEEKLY_SA);
    m.subs.get.mockResolvedValue(unpaid);
    s.links.packageRequestId.mockResolvedValue(FORM);
  });

  it('quote: the open unpaid packages a link may pay, without the ones already linked or paid', async () => {
    const linked = subRow({ id: OLDER, price: 90 });
    const active = subRow({ id: '7c000000-0000-4000-8000-000000000006', status: 'active' });
    m.subs.forStudent.mockResolvedValue([unpaid, linked, active]);
    s.links.forStudent.mockResolvedValue([linkRow({ subscription_id: OLDER })]);
    const res = await post('/sales/payment-links/quote', QUOTE);
    expect(res.statusCode).toBe(200);
    expect(res.json().open_packages).toEqual([
      {
        id: SUB_ID,
        package: '8',
        duration: 90,
        lessons_total: 8,
        starts_on: '2026-11-20',
        price: 200,
        currency: 'SAR',
      },
    ]);
  });

  it('quote: none when the student has no unpaid package', async () => {
    expect((await post('/sales/payment-links/quote', QUOTE)).json().open_packages).toEqual([]);
  });

  it('an admin quotes and links any student’s package; a teacher may not', async () => {
    const none = { leadIds: [], guardianIds: [], studentIds: [], phones: [] };
    m.sales.ownership.mockResolvedValue(none);
    const send = (token: 'admin' | 'teacher', url: string, body: object) =>
      call({ method: 'POST', url: `/sales/payment-links${url}`, token, body });
    const paysExisting = { ...BODY, subscriptionId: SUB_ID, amount: 200 };
    expect((await send('admin', '/quote', QUOTE)).statusCode).toBe(200);
    expect((await send('admin', '', paysExisting)).statusCode).toBe(201);
    expect(s.links.insert).toHaveBeenCalledWith(expect.objectContaining({ created_by: ADMIN.id }));
    s.links.insert.mockClear();
    expect((await send('teacher', '', paysExisting)).statusCode).toBe(403);
    expect(s.links.insert).not.toHaveBeenCalled();
  });

  it('cancelling a link that pays an earlier package keeps that package', async () => {
    s.links.get.mockResolvedValue(linkRow());
    s.links.cancel.mockResolvedValue(linkRow({ status: 'cancelled' }));
    const res = await post(`/sales/payment-links/${linkRow().id}/cancel`);
    expect([res.statusCode, res.json().status]).toEqual([200, 'cancelled']);
    expect(s.links.packageRequestId).toHaveBeenCalledWith(SUB_ID);
    expect(m.cancels.cancel).not.toHaveBeenCalled();
  });

  it('cancelling a link that made its own package still releases it', async () => {
    s.links.packageRequestId.mockResolvedValue(REQ);
    s.links.cancel.mockResolvedValue(linkRow({ status: 'cancelled' }));
    expect((await post(`/sales/payment-links/${linkRow().id}/cancel`)).statusCode).toBe(200);
    expect(m.cancels.cancel).toHaveBeenCalledTimes(1);
  });

  it('a later link never cancels the package an expired link was paying', async () => {
    const stale = linkRow({ expires_at: '2020-01-01T00:00:00Z' });
    s.links.forStudent.mockResolvedValue([stale]);
    m.subs.insert.mockResolvedValue(subRow({ id: OLDER, price: 125 }));
    expect((await post('/sales/payment-links', BODY)).statusCode).toBe(201);
    expect(m.cancels.cancel).not.toHaveBeenCalled();
  });

  it('a package unread is kept: the release is skipped, the cancel still answers', async () => {
    s.links.packageRequestId.mockRejectedValue(new Error('db down'));
    s.links.cancel.mockResolvedValue(linkRow({ status: 'cancelled' }));
    expect((await post(`/sales/payment-links/${linkRow().id}/cancel`)).statusCode).toBe(200);
    expect(m.cancels.cancel).not.toHaveBeenCalled();
  });
});
