import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { subRow } from '@/modules/finance/subscriptions/money/tests/money.fakes';
import { resetMocks, type Mocks } from '@/modules/finance/subscriptions/tests/test-app';
import { stripeApp } from '@/modules/finance/stripe/testing/stripe-app.fakes';
import {
  linkRow,
  SESSION,
  stripeDefaults,
  TOKEN,
  type StripeMocks,
} from '@/modules/finance/stripe/testing/stripe-mocks.fakes';

vi.hoisted(() => {
  process.env.FEATURE_STRIPE = 'test';
  process.env.API_PUBLIC_URL = 'https://api.test.example';
});

const PAGE = `https://api.test.example/pay/${TOKEN}`;

describe('a link cancelled while its page at Stripe is being made', () => {
  let app: NestFastifyApplication;
  let m: Mocks;
  let s: StripeMocks;
  const payNow = async () =>
    (await app.inject({ method: 'GET', url: `/pay/${TOKEN}/checkout` })).headers.location;

  beforeAll(async () => ({ app, m, s } = await stripeApp()));
  afterAll(() => app.close());
  beforeEach(() => {
    resetMocks(m);
    stripeDefaults(s);
    m.subs.get.mockResolvedValue(subRow({ price: 120 }));
    const { sessions } = s.stripe.checkout;
    sessions.create.mockResolvedValue({ id: SESSION, url: 'https://stripe.test/made' });
    sessions.retrieve.mockResolvedValue({ status: 'open', url: 'https://stripe.test/winner' });
  });

  it.each(['cancelled', 'paid'])('%s: that page is closed, the payer sees ours', async (status) => {
    s.links.get.mockResolvedValue(linkRow({ status, stripe_session_id: SESSION }));
    expect(await payNow()).toBe(PAGE);
    expect(s.stripe.checkout.sessions.expire).toHaveBeenCalledWith(SESSION);
  });

  it('the press that lost the race does not follow the winner to a cancelled link', async () => {
    s.links.setSession.mockResolvedValue(false);
    const winner = { stripe_session_id: 'cs_winner' };
    s.links.get.mockResolvedValue(linkRow({ ...winner, status: 'cancelled' }));
    expect(await payNow()).toBe(PAGE);
    s.links.get.mockResolvedValue(linkRow(winner));
    expect(await payNow()).toBe('https://stripe.test/winner');
  });
});
