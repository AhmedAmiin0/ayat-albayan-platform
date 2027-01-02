import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  PAYMENT_ID,
  paymentRow,
  STUDENT_ID,
  SUB_ID,
} from '@/modules/finance/subscriptions/money/tests/money.fakes';
import { SALES_A, type Mocks } from '@/modules/finance/subscriptions/tests/test-app';
import { stripeApp } from '@/modules/finance/stripe/testing/stripe-app.fakes';
import { sessionEvent } from '@/modules/finance/stripe/testing/stripe-events.fakes';
import {
  LINK_ID,
  signed,
  TOKEN,
  type StripeMocks,
} from '@/modules/finance/stripe/testing/stripe-mocks.fakes';
import { LINK_AMOUNT, payWorld } from './pay-world.fakes';

vi.hoisted(() => {
  process.env.FEATURE_STRIPE = 'test';
  process.env.API_PUBLIC_URL = 'https://api.test.example';
});
vi.mock('@/modules/finance/stripe/renewals/plan', async (load) => ({
  ...(await load<object>()),
  renewalInput: () => ({ tier: 'weekly', duration: 90, discount: 0 }),
}));

describe('the payment of a renewal link', () => {
  let app: NestFastifyApplication;
  let m: Mocks;
  let s: StripeMocks;
  let hook: Awaited<ReturnType<typeof stripeApp>>['hook'];

  beforeAll(async () => ({ app, m, s, hook } = await stripeApp()));
  afterAll(() => app.close());
  beforeEach(() => {
    payWorld(m, s);
    const paid = paymentRow({ method: 'card', amount: LINK_AMOUNT, recorded_by: SALES_A.id });
    m.payments.subscription.mockResolvedValue({
      id: SUB_ID,
      student_id: STUDENT_ID,
      currency: 'SAR',
      status: 'unpaid',
      cancel_kind: null,
    });
    m.payments.insert.mockResolvedValue(paid);
    m.payments.get.mockResolvedValue(paid);
    m.activation.afterPayment.mockResolvedValue(true);
  });

  it('is recorded once on the package «pay now» built, like the payment of any link', async () => {
    await app.inject({ method: 'GET', url: `/pay/${TOKEN}/checkout` });
    const patch = { id: 'cs_test_1', amount_total: LINK_AMOUNT * 100 };
    const { body, signature } = signed(sessionEvent('checkout.session.completed', patch));
    expect((await hook(body, signature)).statusCode).toBe(200);
    expect(m.payments.insert).toHaveBeenCalledTimes(1);
    expect(m.payments.insert).toHaveBeenCalledWith(
      expect.objectContaining({ subscription_id: SUB_ID, amount: LINK_AMOUNT, method: 'card' }),
    );
    expect(s.links.markPaid).toHaveBeenCalledWith(
      LINK_ID,
      expect.objectContaining({ paymentId: PAYMENT_ID }),
    );
    // A renewal never changes who brought the student.
    expect(s.links.attribute).not.toHaveBeenCalled();
  });
});
