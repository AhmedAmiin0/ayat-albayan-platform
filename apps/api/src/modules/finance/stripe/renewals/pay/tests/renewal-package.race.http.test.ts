import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { SUB_ID } from '@/modules/finance/subscriptions/money/tests/money.fakes';
import type { Mocks } from '@/modules/finance/subscriptions/tests/test-app';
import { LinkCancel } from '@/modules/finance/stripe/links/link-cancel';
import { stripeApp } from '@/modules/finance/stripe/testing/stripe-app.fakes';
import {
  LINK_ID,
  TOKEN,
  type StripeMocks,
} from '@/modules/finance/stripe/testing/stripe-mocks.fakes';
import { payWorld, type PayWorld } from './pay-world.fakes';

vi.hoisted(() => {
  process.env.FEATURE_STRIPE = 'test';
  process.env.API_PUBLIC_URL = 'https://api.test.example';
});
vi.mock('@/modules/finance/stripe/renewals/plan', async (load) => ({
  ...(await load<object>()),
  renewalInput: () => ({ tier: 'weekly', duration: 90, discount: 0 }),
}));

const PAGE = `https://api.test.example/pay/${TOKEN}`;
let app: NestFastifyApplication;
let m: Mocks;
let s: StripeMocks;
let w: PayWorld;
const payNow = async () => {
  const res = await app.inject({ method: 'GET', url: `/pay/${TOKEN}/checkout` });
  return [res.statusCode, res.headers.location];
};
const cancelLink = () => {
  w.link = { ...w.link, status: 'cancelled' };
};
/** Runs `change` right after this mock did its work once. */
function then(mock: StripeMocks['links']['get'], change: () => unknown): void {
  const work = mock.getMockImplementation();
  mock.mockImplementationOnce(async (...args: unknown[]) => {
    const done: unknown = await work?.(...args);
    await change();
    return done;
  });
}

beforeAll(async () => ({ app, m, s } = await stripeApp()));
afterAll(() => app.close());
beforeEach(() => {
  w = payWorld(m, s);
});

describe('two presses on «pay now» at once', () => {
  it('one package, both reach a page that can be paid, and nobody is told', async () => {
    const both = await Promise.all([payNow(), payNow()]);
    const open = [...w.pages].filter(([, status]) => status === 'open');
    expect([w.packages.length, open.length]).toEqual([1, 1]);
    for (const [status, url] of both)
      expect([status, url]).toEqual([303, `https://stripe.test/${open[0]?.[0] ?? ''}`]);
    expect(s.push.notifySales).not.toHaveBeenCalled();
  });

  it('the second is refused as a double of the first: it takes the first one’s package', async () => {
    await payNow();
    w.link = { ...w.link, subscription_id: null, stripe_session_id: null };
    w.facts = { own: null }; // as both read it before either built anything
    m.subs.byRequest.mockResolvedValueOnce(null);
    expect(await payNow()).toEqual([303, 'https://stripe.test/cs_test_2']);
    expect(m.subs.insert).toHaveBeenCalledTimes(1);
    expect(w.link.subscription_id).toBe(SUB_ID);
    expect(s.push.notifySales).not.toHaveBeenCalled();
  });
});

describe('the link is cancelled while the family presses «pay now»', () => {
  it('while the package is built: the package is released, and the page is shown', async () => {
    then(m.subs.insert, cancelLink);
    expect(await payNow()).toEqual([303, PAGE]);
    expect(w.packages.map((p) => p.status)).toEqual(['cancelled']);
    expect(w.pages.size).toBe(0);
  });

  it('the job ends it at the same moment: one package, released, and no page at Stripe', async () => {
    then(m.subs.insert, () => app.get(LinkCancel).close(LINK_ID, 'the-job'));
    expect(await payNow()).toEqual([303, PAGE]);
    expect([w.link.status, w.packages.map((p) => p.status)]).toEqual(['cancelled', ['cancelled']]);
    expect(w.pages.size).toBe(0);
  });

  it('the job ends it once the page at Stripe is made: that page is closed', async () => {
    then(s.links.setSession, () => app.get(LinkCancel).close(LINK_ID, 'the-job'));
    expect(await payNow()).toEqual([303, PAGE]);
    expect([...w.pages.values()]).toEqual(['expired']);
    expect(w.packages.map((p) => p.status)).toEqual(['cancelled']);
  });

  it('while the page at Stripe is made: that page is closed', async () => {
    then(s.stripe.checkout.sessions.create, cancelLink);
    expect(await payNow()).toEqual([303, PAGE]);
    expect([...w.pages.values()]).toEqual(['expired']);
  });
});

describe('a package that stands already', () => {
  it('cancelled by a person before it was attached: it is not sold', async () => {
    s.renewals.attach.mockRejectedValueOnce(new Error('stopped'));
    await payNow();
    for (const made of w.packages) made.status = 'cancelled';
    expect(await payNow()).toEqual([303, PAGE]);
    expect([w.link.status, w.pages.size]).toEqual(['cancelled', 0]);
  });

  it('the job attached it between the two writes: the family pays', async () => {
    then(m.subs.insert, () => {
      w.link = { ...w.link, subscription_id: SUB_ID };
    });
    expect(await payNow()).toEqual([303, 'https://stripe.test/cs_test_1']);
  });

  it('left behind by a copy that stopped: it is attached, and no second one is built', async () => {
    s.renewals.attach.mockRejectedValueOnce(new Error('stopped'));
    expect(await payNow()).toEqual([303, PAGE]);
    expect(await payNow()).toEqual([303, 'https://stripe.test/cs_test_1']);
    expect([w.packages.length, w.link.subscription_id]).toEqual([1, SUB_ID]);
  });

  it('paid by a transfer before it was attached: the link closes, never a second payment', async () => {
    s.renewals.attach.mockRejectedValueOnce(new Error('stopped'));
    await payNow();
    m.subs.paid.mockResolvedValue(new Map([[SUB_ID, 130]]));
    expect(await payNow()).toEqual([303, PAGE]);
    expect([w.link.status, w.pages.size]).toEqual(['cancelled', 0]);
  });
});
