import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { PackageRenewalsJob } from '@/modules/finance/stripe/renewals/package-renewals.job';
import { FINISHED_ID } from '@/modules/finance/stripe/testing/renewal.fakes';
import { stripeApp } from '@/modules/finance/stripe/testing/stripe-app.fakes';
import { TOKEN } from '@/modules/finance/stripe/testing/stripe-mocks.fakes';
import { SUB_ID } from '@/modules/finance/subscriptions/money/tests/money.fakes';
import { arrives, familyWrites, type Harness, type JoinedWorld } from './joined-family.fakes';
import { joined } from './joined-tables.fakes';

vi.hoisted(() => {
  process.env.FEATURE_STRIPE = 'test';
  process.env.API_PUBLIC_URL = 'https://api.test.example';
});

const STRIPE_PAGE = 'https://stripe.test/cs_test_1';
let h: Harness;
let w: JoinedWorld;
const clock = (time: string) => vi.setSystemTime(new Date(`2027-01-${time}Z`));
/** One run of the real job at this instant of January 2027. */
const run = async (time: string) => {
  clock(time);
  await h.app.get(PackageRenewalsJob).runOnce();
};
const payNow = async () =>
  (await h.app.inject({ method: 'GET', url: `/pay/${TOKEN}/checkout` })).headers.location;
const keys = () => w.messages.map((m) => m.dedup_key);
const row = () => w.rows[0];

beforeAll(async () => (h = await stripeApp()));
afterAll(() => h.app.close());
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  clock('04T09:00');
  w = joined(h);
});
afterEach(() => {
  // Nothing on this way is a person's to follow up.
  expect(h.s.push.notifySales).not.toHaveBeenCalled();
  vi.useRealTimers();
});

describe('a finished package, from the last lesson to the payment', () => {
  it('writes nothing for two hours, then sends the link at the finished price', async () => {
    await run('04T10:30');
    expect([w.messages, w.isLinkMade]).toEqual([[], false]);
    await run('04T11:30');
    expect(keys()).toEqual([`renewal_link:${FINISHED_ID}`]);
    expect(w.messages[0]?.template_params).toMatchObject({ '2': '4 حلقات', '3': '145 ر.س' });
    expect(w.link).toMatchObject({ amount: 145, subscription_id: null, kind: 'renewal' });
    expect(row()).toMatchObject({ state: 'link_sent', link_id: w.link.id });
  });

  it('delivered and paid: one package, one page, and the row closes as paid', async () => {
    await run('04T11:30');
    arrives(w, 'renewal_link:', { status: 'delivered' });
    await run('05T09:00');
    expect(await payNow()).toBe(STRIPE_PAGE);
    expect(w.packages.map((p) => p.id)).toEqual([FINISHED_ID, SUB_ID]);
    await run('05T09:01');
    expect(row()?.state).toBe('link_sent');
    w.link = { ...w.link, status: 'paid' };
    w.paid.set(SUB_ID, 145);
    await run('05T09:02');
    expect(row()).toMatchObject({ state: 'closed', why: 'paid' });
    expect(keys()).toHaveLength(1);
  });

  it('held back: «finished» goes out, the answer brings the link, and it can be paid', async () => {
    await run('04T11:30');
    arrives(w, 'renewal_link:', { status: 'failed', error_code: '131049' });
    await run('04T11:31');
    expect(keys()[1]).toBe(`package_finished:${FINISHED_ID}`);
    arrives(w, 'package_finished:', { status: 'read' });
    await run('05T20:00');
    expect(row()?.state).toBe('notice_sent');
    clock('05T20:05');
    familyWrites(w, 'كيف ندفع؟');
    await run('05T20:06');
    const reply = w.messages.at(-1);
    expect(reply?.dedup_key).toBe(`renewal_reply:${FINISHED_ID}`);
    expect(reply?.body).toContain(`https://api.test.example/pay/${w.link.token}`);
    expect(w.link.expires_at).toBe('2027-01-12T20:06:00.000Z');
    expect(row()?.state).toBe('reply_sent');
    expect(await payNow()).toBe(STRIPE_PAGE);
  });

  it('pressing «pay now» while the job runs: one package, and the link stays payable', async () => {
    await run('04T11:30');
    arrives(w, 'renewal_link:', { status: 'delivered' });
    const [page] = await Promise.all([payNow(), run('04T12:00')]);
    await run('04T12:01');
    expect(page).toBe(STRIPE_PAGE);
    expect(w.packages).toHaveLength(2);
    expect(w.link).toMatchObject({ status: 'open', subscription_id: SUB_ID });
    expect([...w.pages.values()]).toEqual(['open']);
  });
});
