import { describe, expect, it } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { BalanceRepo } from '@/modules/finance/subscriptions/money/balance.repo';

const RULES = 'schedule_rules';

describe('BalanceRepo.courseEnds: the last rule day of each package’s course', () => {
  it('reads three columns of the capped rules and keeps the latest day per package', async () => {
    const data = [
      { subscription_id: 's1', ends_on: '2026-12-10', status: 'active' },
      { subscription_id: 's1', ends_on: '2026-12-20', status: 'active' },
      { subscription_id: 's1', ends_on: '2026-12-01', status: 'active' },
      { subscription_id: 's2', ends_on: '2027-01-05', status: 'paused' },
      { subscription_id: null, ends_on: '2027-02-01', status: 'active' },
      { subscription_id: 's3', ends_on: null, status: 'active' },
    ];
    const { db, calls, trips } = fakeDb({ [RULES]: [{ data }] });
    const out = await new BalanceRepo(db).courseEnds(['s1', 's2', 's3']);
    expect(trips).toEqual([RULES]);
    expect(calls.find((c) => c.method === 'select')?.args).toEqual([
      'subscription_id, ends_on, status',
    ]);
    expect(calls.find((c) => c.method === 'in')?.args).toEqual([
      'subscription_id',
      ['s1', 's2', 's3'],
    ]);
    expect(calls.find((c) => c.method === 'not')?.args).toEqual(['ends_on', 'is', null]);
    expect(Object.fromEntries(out)).toEqual({ s1: '2026-12-20', s2: '2027-01-05' });
  });

  it('a rule that never ran (stored ended on its own first day) never ends a live course', async () => {
    // An 8-lesson course booked from Sun 7 Feb, moved to start Sun 20 Dec: its last day is 12 Jan.
    const data = [
      { subscription_id: 's1', ends_on: '2027-02-07', status: 'ended' },
      { subscription_id: 's1', ends_on: '2027-01-12', status: 'active' },
      { subscription_id: 's2', ends_on: '2026-12-01', status: 'ended' },
      { subscription_id: 's2', ends_on: '2026-12-20', status: 'ended' },
    ];
    const { db } = fakeDb({ [RULES]: [{ data }] });
    const out = await new BalanceRepo(db).courseEnds(['s1', 's2']);
    expect(Object.fromEntries(out)).toEqual({ s1: '2027-01-12', s2: '2026-12-20' });
  });

  it('no package: no trip, an empty map', async () => {
    const { db, trips } = fakeDb({});
    expect((await new BalanceRepo(db).courseEnds([])).size).toBe(0);
    expect(trips).toEqual([]);
  });
});
