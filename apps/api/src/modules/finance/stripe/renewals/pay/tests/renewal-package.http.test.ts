import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { SUB_ID, STUDENT_ID } from '@/modules/finance/subscriptions/money/tests/money.fakes';
import { SALES_A, type Mocks } from '@/modules/finance/subscriptions/tests/test-app';
import { stripeApp } from '@/modules/finance/stripe/testing/stripe-app.fakes';
import { packageView, renewalFacts } from '@/modules/finance/stripe/testing/renewal.fakes';
import { REQ, TOKEN, type StripeMocks } from '@/modules/finance/stripe/testing/stripe-mocks.fakes';
import { LINK_AMOUNT, payWorld, type PayWorld } from './pay-world.fakes';

vi.hoisted(() => {
  process.env.FEATURE_STRIPE = 'test';
  process.env.API_PUBLIC_URL = 'https://api.test.example';
});

const PAGE = `https://api.test.example/pay/${TOKEN}`;
/** Past midnight in Riyadh, still the day before in UTC. */
const LATE = new Date('2027-01-05T22:30:00Z');
const student = (status: 'paused' | 'churned' | 'trial' | 'expired' | 'pending_renewal') => ({
  student: { ...renewalFacts().student, status },
});

let app: NestFastifyApplication;
let m: Mocks;
let s: StripeMocks;
let w: PayWorld;
const payNow = async () => {
  const res = await app.inject({ method: 'GET', url: `/pay/${TOKEN}/checkout` });
  return res.headers.location;
};
const pageStatus = async () => {
  const headers = { accept: 'application/json' };
  return (await app.inject({ method: 'GET', url: `/pay/${TOKEN}`, headers })).json().status;
};

beforeAll(async () => ({ app, m, s } = await stripeApp()));
afterAll(() => app.close());
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: LATE });
  w = payWorld(m, s);
});
afterEach(() => vi.useRealTimers());

describe('«pay now» on the link of a finished package', () => {
  it('builds the package at the link’s price, from today in Riyadh, then opens Stripe', async () => {
    expect(await payNow()).toBe('https://stripe.test/cs_test_1');
    expect(m.subs.insert).toHaveBeenCalledTimes(1);
    expect(m.subs.insert).toHaveBeenCalledWith(
      expect.objectContaining({
        student_id: STUDENT_ID,
        price: LINK_AMOUNT,
        currency: 'SAR',
        lessons_total: 4,
        starts_on: '2027-01-06',
        status: 'unpaid',
        client_request_id: REQ,
        created_by: SALES_A.id,
      }),
    );
    const params = s.stripe.checkout.sessions.create.mock.calls[0]?.[0];
    expect(params.metadata).toMatchObject({ subscription_id: SUB_ID });
    expect(w.link.subscription_id).toBe(SUB_ID);
  });

  it('a second press opens the same page and builds nothing more', async () => {
    await payNow();
    expect(await payNow()).toBe('https://stripe.test/cs_test_1');
    expect([w.packages.length, w.pages.size]).toEqual([1, 1]);
  });

  it('opening the page alone writes nothing', async () => {
    expect(await pageStatus()).toBe('open');
    const writes = [m.subs.insert, s.renewals.attach, s.links.cancel, s.links.setSession];
    for (const write of writes) expect(write).not.toHaveBeenCalled();
    expect(s.renewals.byLink).not.toHaveBeenCalled();
  });

  it.each(['pending_renewal', 'expired'] as const)('a student who is %s may pay', async (is) => {
    w.facts = student(is);
    expect(await payNow()).toBe('https://stripe.test/cs_test_1');
  });
});

describe('a renewal the student no longer needs: no package, and the page says cancelled', () => {
  it.each([
    ['renewed another way', { after: [packageView({ id: 'later', status: 'unpaid' })] }],
    ['on a pause', { paused: true }],
    ['a paused student', student('paused')],
    ['a student who left', student('churned')],
    ['a student back in trial', student('trial')],
  ])('%s', async (_why, facts) => {
    w.facts = facts;
    expect(await payNow()).toBe(PAGE);
    expect(await pageStatus()).toBe('cancelled');
    expect([w.packages, w.pages.size]).toEqual([[], 0]);
  });
});

describe('a second press, after the package was built', () => {
  it.each([
    ['another package was sold', { after: [packageView({ id: 'later', status: 'active' })] }],
    ['the lessons are paused', { paused: true }],
  ])('%s meanwhile: no new page, and the link ends', async (_why, facts) => {
    await payNow();
    w.pages.set('cs_test_1', 'expired');
    w.facts = facts;
    expect(await payNow()).toBe(PAGE);
    expect(await pageStatus()).toBe('cancelled');
    expect([w.pages.size, w.packages[0]?.status]).toEqual([1, 'cancelled']);
  });
});

describe('links that are not the platform’s own', () => {
  it('an ordinary link goes to Stripe, and nothing is asked about its student', async () => {
    await payNow();
    s.renewals.byLink.mockResolvedValue(null);
    s.facts.of.mockClear();
    w.link = { ...w.link, stripe_session_id: null };
    expect(await payNow()).toBe('https://stripe.test/cs_test_2');
    expect(s.facts.of).not.toHaveBeenCalled();
  });

  it('a link without a package that no finished package stands with can never be paid', async () => {
    s.renewals.byLink.mockResolvedValue(null);
    expect(await payNow()).toBe(PAGE);
    expect([w.packages, w.pages.size]).toEqual([[], 0]);
    expect(await pageStatus()).toBe('open');
  });
});
