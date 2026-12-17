import { describe, expect, it } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { BalanceRepo } from '@/modules/finance/subscriptions/money/balance.repo';

const RULES = 'schedule_rules';
const FROM = '2026-11-01';

describe('BalanceRepo.courseEnds: the last rule day of each package’s course', () => {
  it('reads three columns of the capped rules and keeps the latest day per package', async () => {
    const data = [
      { subscription_id: 's1', starts_on: FROM, ends_on: '2026-12-10' },
      { subscription_id: 's1', starts_on: FROM, ends_on: '2026-12-20' },
      { subscription_id: 's1', starts_on: FROM, ends_on: '2026-12-01' },
      { subscription_id: 's2', starts_on: FROM, ends_on: '2027-01-05' },
      { subscription_id: null, starts_on: FROM, ends_on: '2027-02-01' },
      { subscription_id: 's3', starts_on: FROM, ends_on: null },
    ];
    const { db, calls, trips } = fakeDb({ [RULES]: [{ data }] });
    const out = await new BalanceRepo(db).courseEnds(['s1', 's2', 's3']);
    expect(trips).toEqual([RULES]);
    expect(calls.find((c) => c.method === 'select')?.args).toEqual([
      'subscription_id, starts_on, ends_on',
    ]);
    expect(calls.find((c) => c.method === 'in')?.args).toEqual([
      'subscription_id',
      ['s1', 's2', 's3'],
    ]);
    expect(calls.find((c) => c.method === 'not')?.args).toEqual(['ends_on', 'is', null]);
    expect(Object.fromEntries(out)).toEqual({ s1: '2026-12-20', s2: '2027-01-05' });
  });

  it('a rule that never ran (ended the day before its first) never ends a course', async () => {
    // An 8-lesson course booked from Sun 7 Feb, moved to start Sun 20 Dec: its last day is 12 Jan,
    // whether its new rules still run or have ended too (the daily job, a stop).
    const never = { starts_on: '2027-02-07', ends_on: '2027-02-06' };
    const data = [
      { subscription_id: 's1', ...never },
      { subscription_id: 's1', starts_on: '2026-12-20', ends_on: '2027-01-12' },
      { subscription_id: 's2', ...never },
      { subscription_id: 's2', starts_on: '2026-11-02', ends_on: '2026-11-30' },
      { subscription_id: 's3', ...never },
    ];
    const { db } = fakeDb({ [RULES]: [{ data }] });
    const out = await new BalanceRepo(db).courseEnds(['s1', 's2', 's3']);
    expect(Object.fromEntries(out)).toEqual({ s1: '2027-01-12', s2: '2026-11-30' });
  });

  it('an old rule ended on its own first day (no backfill) still holds that day', async () => {
    const data = [{ subscription_id: 's1', starts_on: '2027-02-07', ends_on: '2027-02-07' }];
    const { db } = fakeDb({ [RULES]: [{ data }] });
    const out = await new BalanceRepo(db).courseEnds(['s1']);
    expect(Object.fromEntries(out)).toEqual({ s1: '2027-02-07' });
  });

  it('no package: no trip, an empty map', async () => {
    const { db, trips } = fakeDb({});
    expect((await new BalanceRepo(db).courseEnds([])).size).toBe(0);
    expect(trips).toEqual([]);
  });
});
