import { describe, expect, it } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { BalanceRepo } from '@/modules/finance/subscriptions/money/balance.repo';

const RULES = 'schedule_rules';

describe('BalanceRepo.courseEnds: the last rule day of each package’s course', () => {
  it('reads two columns of the capped rules and keeps the latest day per package', async () => {
    const data = [
      { subscription_id: 's1', ends_on: '2026-12-10' },
      { subscription_id: 's1', ends_on: '2026-12-20' },
      { subscription_id: 's1', ends_on: '2026-12-01' },
      { subscription_id: 's2', ends_on: '2027-01-05' },
      { subscription_id: null, ends_on: '2027-02-01' },
      { subscription_id: 's3', ends_on: null },
    ];
    const { db, calls, trips } = fakeDb({ [RULES]: [{ data }] });
    const out = await new BalanceRepo(db).courseEnds(['s1', 's2', 's3']);
    expect(trips).toEqual([RULES]);
    expect(calls.find((c) => c.method === 'select')?.args).toEqual(['subscription_id, ends_on']);
    expect(calls.find((c) => c.method === 'in')?.args).toEqual([
      'subscription_id',
      ['s1', 's2', 's3'],
    ]);
    expect(calls.find((c) => c.method === 'not')?.args).toEqual(['ends_on', 'is', null]);
    expect(Object.fromEntries(out)).toEqual({ s1: '2026-12-20', s2: '2027-01-05' });
  });

  it('no package: no trip, an empty map', async () => {
    const { db, trips } = fakeDb({});
    expect((await new BalanceRepo(db).courseEnds([])).size).toBe(0);
    expect(trips).toEqual([]);
  });
});
