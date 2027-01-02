import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { PackageRenewalsJob } from '@/modules/finance/stripe/renewals/package-renewals.job';
import { FinishedPackagesRepo } from '@/modules/finance/stripe/renewals/preview';
import { FINISHED_ID, renewalRow } from '@/modules/finance/stripe/testing/renewal.fakes';
import { stripeApp } from '@/modules/finance/stripe/testing/stripe-app.fakes';
import { PAYMENT_ID as OTHER_ID } from '@/modules/finance/subscriptions/money/tests/money.fakes';
import { FINISHED, FOUND_AT, type JoinedWorld } from './joined-family.fakes';
import { joined } from './joined-tables.fakes';

vi.hoisted(() => {
  process.env.FEATURE_STRIPE = 'test';
  process.env.API_PUBLIC_URL = 'https://api.test.example';
});

const ROW = { found_at: FOUND_AT, changed_at: FOUND_AT };
let h: Awaited<ReturnType<typeof stripeApp>>;
let w: JoinedWorld;
const preview = async () =>
  (await h.call({ method: 'GET', url: '/admin/package-renewals/preview' })).json();
const runJob = () => h.app.get(PackageRenewalsJob).runOnce();

beforeAll(async () => {
  h = await stripeApp();
  const packages = [{ subscription_id: FINISHED_ID, ended_at: FOUND_AT }];
  const lately = async () => ({ packages, total: 1 });
  Object.assign(h.app.get(FinishedPackagesRepo), { lately });
});
afterAll(() => h.app.close());
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2027-01-04T11:30Z') });
  w = joined(h);
});
afterEach(() => vi.useRealTimers());

describe('the list an admin reads, over the same parts as the job', () => {
  it('shows the message the job then sends, with another address and without writing', async () => {
    const { problems, rows } = await preview();
    expect(problems).toEqual([]);
    expect(rows).toEqual([expect.objectContaining({ verdict: 'send', amount: 145 })]);
    expect([w.messages, w.isLinkMade, w.rows]).toEqual([[], false, [renewalRow(ROW)]]);
    await runJob();
    const sent = Object.values(w.messages[0]?.template_params ?? {});
    for (const value of sent.slice(0, 3)) expect(rows[0].text).toContain(value);
    expect(rows[0].text).toContain('https://api.test.example/pay/xxxxxxxx');
    expect(rows[0].text).not.toContain(sent[3]);
  });

  it('after the message went out, the same package is no longer one to write to', async () => {
    await runJob();
    Object.assign(w.messages[0] ?? {}, { dedup_key: 'renewal_link:written-by-hand' });
    expect((await preview()).rows).toEqual([
      expect.objectContaining({ verdict: 'already_written', text: null }),
    ]);
  });

  it('a renewal sold meanwhile is told as renewed, and the job sends nothing either', async () => {
    w.packages.push({ ...FINISHED, id: OTHER_ID, starts_on: '2027-01-05' });
    w.paid.set(OTHER_ID, 145);
    expect((await preview()).rows[0].verdict).toBe('renewed');
    await runJob();
    expect([w.messages, w.rows[0]?.why]).toEqual([[], 'renewed']);
  });

  it('sending is stopped: told on top, and the job waits', async () => {
    w.switches = { open: true, automaticOn: false };
    expect((await preview()).problems).toEqual(['messages_off']);
    await runJob();
    expect([w.messages, w.rows[0]?.state]).toEqual([[], 'waiting']);
  });
});
