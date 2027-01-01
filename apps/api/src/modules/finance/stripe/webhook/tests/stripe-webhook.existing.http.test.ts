import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  PAYMENT_ID,
  paymentRow,
  STUDENT_ID,
  SUB_ID,
  subRow,
} from '@/modules/finance/subscriptions/money/tests/money.fakes';
import { resetMocks, SALES_A, type Mocks } from '@/modules/finance/subscriptions/tests/test-app';
import { stripeApp } from '@/modules/finance/stripe/testing/stripe-app.fakes';
import { sessionEvent } from '@/modules/finance/stripe/testing/stripe-events.fakes';
import {
  LINK_ID,
  linkRow,
  signed,
  stripeDefaults,
  type StripeMocks,
} from '@/modules/finance/stripe/testing/stripe-mocks.fakes';

vi.hoisted(() => {
  process.env.FEATURE_STRIPE = 'test';
});

const FORM = '7c000000-0000-4000-8000-000000000003';

describe('POST /webhooks/stripe: a link on an existing unpaid package', () => {
  let app: NestFastifyApplication;
  let m: Mocks;
  let s: StripeMocks;
  let hook: Awaited<ReturnType<typeof stripeApp>>['hook'];
  const post = (payload: object) => {
    const { body, signature } = signed(payload);
    return hook(body, signature);
  };

  beforeAll(async () => ({ app, m, s, hook } = await stripeApp()));
  afterAll(() => app.close());
  beforeEach(() => {
    resetMocks(m);
    stripeDefaults(s);
    const link = linkRow({ kind: 'renewal', amount: 120, client_request_id: FORM });
    s.links.get.mockResolvedValue(link);
    s.links.packageRequestId.mockResolvedValue('7c000000-0000-4000-8000-0000000000f0');
    const sub = { id: SUB_ID, student_id: STUDENT_ID, currency: 'SAR', status: 'unpaid' };
    m.payments.subscription.mockResolvedValue({ ...sub, cancel_kind: null });
    m.subs.get.mockResolvedValue(subRow({ price: 120 }));
    const paid = paymentRow({ method: 'card', amount: 120, recorded_by: SALES_A.id });
    m.payments.insert.mockResolvedValue(paid);
    m.payments.get.mockResolvedValue(paid);
    m.activation.afterPayment.mockResolvedValue(true);
  });

  it('paid in full: one card payment on that package, which the recompute activates', async () => {
    expect((await post(sessionEvent('checkout.session.completed'))).statusCode).toBe(200);
    expect(m.payments.insert).toHaveBeenCalledTimes(1);
    expect(m.payments.insert).toHaveBeenCalledWith(
      expect.objectContaining({ subscription_id: SUB_ID, amount: 120, method: 'card' }),
    );
    expect(m.activation.afterPayment).toHaveBeenCalledWith(STUDENT_ID, SALES_A.id, PAYMENT_ID);
    expect(s.links.markPaid).toHaveBeenCalledWith(
      LINK_ID,
      expect.objectContaining({ paymentId: PAYMENT_ID }),
    );
    expect(m.subs.insert).not.toHaveBeenCalled();
  });

  it('a renewal link never changes who brought the student', async () => {
    await post(sessionEvent('checkout.session.completed'));
    expect(s.links.attribute).not.toHaveBeenCalled();
  });

  it('an admin’s link: the database refuses the credit, the payment is kept', async () => {
    s.links.get.mockResolvedValue(linkRow({ amount: 120, client_request_id: FORM }));
    s.links.student.mockResolvedValue({ broughtBy: null, priced: [SUB_ID] });
    s.links.attribute.mockRejectedValueOnce(new Error('invalid_assistant'));
    expect((await post(sessionEvent('checkout.session.completed'))).statusCode).toBe(200);
    expect(s.links.attribute).toHaveBeenCalledTimes(1);
    expect(m.payments.insert).toHaveBeenCalledTimes(1);
    expect(s.links.markPaid).toHaveBeenCalledTimes(1);
  });
});
