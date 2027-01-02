import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { PackageRenewalsJob } from '@/modules/finance/stripe/renewals/package-renewals.job';
import { FINISHED_ID } from '@/modules/finance/stripe/testing/renewal.fakes';
import { stripeApp } from '@/modules/finance/stripe/testing/stripe-app.fakes';
import { TOKEN } from '@/modules/finance/stripe/testing/stripe-mocks.fakes';
import {
  PAYMENT_ID as OTHER_ID,
  SUB_ID,
  WEEKLY_SA,
} from '@/modules/finance/subscriptions/money/tests/money.fakes';
import {
  arrives,
  familyWrites,
  FINISHED,
  type Harness,
  type JoinedWorld,
} from './joined-family.fakes';
import { joined } from './joined-tables.fakes';

vi.hoisted(() => {
  process.env.FEATURE_STRIPE = 'test';
  process.env.API_PUBLIC_URL = 'https://api.test.example';
});

const PAGE = `https://api.test.example/pay/${TOKEN}`;
let h: Harness;
let w: JoinedWorld;
const run = async (time: string) => {
  vi.setSystemTime(new Date(`2027-01-${time}Z`));
  await h.app.get(PackageRenewalsJob).runOnce();
};
const payNow = async () =>
  (await h.app.inject({ method: 'GET', url: `/pay/${TOKEN}/checkout` })).headers.location;
const told = () => h.s.push.notifySales.mock.calls.map(([, event]) => event.subject);
const ownPackage = () => w.packages.find((p) => p.id === SUB_ID)?.status;

beforeAll(async () => (h = await stripeApp()));
afterAll(() => h.app.close());
beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  w = joined(h);
});
afterEach(() => vi.useRealTimers());

describe('a renewal link nobody may pay any more', () => {
  beforeEach(async () => {
    await run('04T11:30');
    arrives(w, 'renewal_link:', { status: 'delivered' });
  });

  it('its package was paid by transfer: the page is closed, never a second payment', async () => {
    await payNow();
    w.paid.set(SUB_ID, 145);
    await run('05T09:00');
    expect([w.link.status, ...w.pages.values()]).toEqual(['cancelled', 'expired']);
    expect(w.rows[0]).toMatchObject({ state: 'closed', why: 'paid' });
    expect([ownPackage(), await payNow(), told()]).toEqual(['unpaid', PAGE, []]);
  });

  it('another package was sold while the family presses «pay now»: none of ours is left', async () => {
    w.packages.push({ ...FINISHED, id: OTHER_ID, starts_on: '2027-01-05', status: 'active' });
    w.paid.set(OTHER_ID, 145);
    await Promise.all([payNow(), run('05T09:00')]);
    await run('05T09:01');
    expect(w.link.status).toBe('cancelled');
    expect([...w.pages.values()]).not.toContain('open');
    expect(ownPackage() ?? 'cancelled').toBe('cancelled');
    expect([w.rows[0]?.why, told()]).toEqual(['renewed', []]);
  });

  it('opened but never paid: the package goes, its task is back, and she is told once', async () => {
    await payNow();
    await run('11T11:00');
    expect(w.link.status).toBe('open');
    await run('11T12:31');
    expect([w.link.status, ownPackage()]).toEqual(['cancelled', 'cancelled']);
    expect(h.s.renewals.reopenTasks).toHaveBeenCalledWith(FINISHED_ID);
    await run('11T12:32');
    expect(w.rows[0]).toMatchObject({ state: 'closed', why: 'unpaid' });
    expect(told()).toEqual([`package_renewal:${FINISHED_ID}:unpaid`]);
  });

  it('the office cancelled the package it made: the page that is open at Stripe is closed', async () => {
    await payNow();
    for (const p of w.packages) if (p.id === SUB_ID) p.status = 'cancelled';
    await run('05T09:00');
    expect([w.link.status, ...w.pages.values()]).toEqual(['cancelled', 'expired']);
    expect([w.rows[0]?.why, told()]).toEqual(['link_cancelled', []]);
  });

  it('the office cancelled it by hand: closed in one run, without a word', async () => {
    w.link = { ...w.link, status: 'cancelled' };
    await run('05T09:00');
    expect([w.rows[0]?.why, told()]).toEqual(['link_cancelled', []]);
  });
});

describe('what the platform leaves to a person', () => {
  it('another price today: no link, and the assistant chooses', async () => {
    h.m.pricing.quote.mockResolvedValue({ ...WEEKLY_SA, price: 160, afterDiscount: 160 });
    await run('04T11:30');
    expect([w.isLinkMade, w.messages]).toEqual([false, []]);
    expect([w.rows[0]?.why, told()]).toEqual(['price', [`package_renewal:${FINISHED_ID}:price`]]);
  });

  it('the family says it has paid: no link as an answer, and the link is ended', async () => {
    await run('04T11:30');
    arrives(w, 'renewal_link:', { status: 'failed', error_code: '131049' });
    await run('04T11:31');
    vi.setSystemTime(new Date('2027-01-04T12:00Z'));
    familyWrites(w, 'تم التحويل');
    await run('04T12:01');
    expect(w.messages.map((m) => m.dedup_key)).not.toContain(`renewal_reply:${FINISHED_ID}`);
    expect(w.link.status).toBe('cancelled');
    expect([w.rows[0]?.why, told().at(-1)]).toEqual([
      'says_paid',
      `package_renewal:${FINISHED_ID}:says_paid`,
    ]);
  });

  it('switched off after the link was queued: it never leaves, and no other follows', async () => {
    await run('04T11:30');
    w.rule = { ...w.rule, enabled: false };
    await run('04T11:31');
    await run('04T12:30');
    expect(w.messages).toEqual([
      expect.objectContaining({ status: 'failed', error_code: 'stale' }),
    ]);
  });
});
