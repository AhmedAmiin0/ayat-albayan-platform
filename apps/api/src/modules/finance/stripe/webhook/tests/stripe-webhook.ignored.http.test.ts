import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetMocks, type Mocks } from '@/modules/finance/subscriptions/tests/test-app';
import { stripeApp } from '@/modules/finance/stripe/testing/stripe-app.fakes';
import { chargeEvent } from '@/modules/finance/stripe/testing/stripe-events.fakes';
import {
  signed,
  stripeDefaults,
  type StripeMocks,
} from '@/modules/finance/stripe/testing/stripe-mocks.fakes';

vi.hoisted(() => {
  process.env.FEATURE_STRIPE = 'test';
});

describe('POST /webhooks/stripe: an event type with no handler', () => {
  let app: NestFastifyApplication;
  let m: Mocks;
  let s: StripeMocks;
  let hook: Awaited<ReturnType<typeof stripeApp>>['hook'];

  beforeAll(async () => ({ app, m, s, hook } = await stripeApp()));
  afterAll(() => app.close());
  beforeEach(() => {
    resetMocks(m);
    stripeDefaults(s);
  });

  it('is acknowledged and closed as ignored, and records nothing', async () => {
    const { body, signature } = signed(chargeEvent('customer.created', { id: 'cus_1' }));
    expect((await hook(body, signature)).statusCode).toBe(200);
    expect(s.events.done).toHaveBeenCalledWith('evt_9', 'ignored');
    expect(m.payments.insert).not.toHaveBeenCalled();
  });
});
