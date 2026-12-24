import { describe, expect, it } from 'vitest';
import { MAX_ROWS } from '@/common/db/read-all';
import { fakeDb } from '@/common/db/testing/fake-db';
import { MyRepo } from './my.repo';

const rows = (count: number, prefix: string) =>
  Array.from({ length: count }, (_, i) => ({ id: `${prefix}${i}` }));
const twoPages = () => [{ data: rows(MAX_ROWS, 'a') }, { data: rows(1, 'b') }];

type Calls = ReturnType<typeof fakeDb>['calls'];
const argsOf = (calls: Calls, method: string) =>
  calls.filter((c) => c.method === method).map((c) => c.args);

const RANGES = [
  [0, 999],
  [1000, 1999],
];

describe('the wallet adds every row: PostgREST cuts an answer at 1,000 without a word', () => {
  it('1,001 commissions are all read, in one fixed order', async () => {
    const { db, calls } = fakeDb({ assistant_commissions: twoPages() });
    const read = await new MyRepo(db).commissions('a1');
    expect(read).toHaveLength(1001);
    expect(read.at(-1)?.id).toBe('b0');
    expect(argsOf(calls, 'range')).toEqual(RANGES);
    expect(argsOf(calls, 'order').slice(0, 2)).toEqual([['earned_at'], ['id']]);
  });

  it('1,001 adjustments are all read, in one fixed order', async () => {
    const { db, calls } = fakeDb({ assistant_adjustments: twoPages() });
    const read = await new MyRepo(db).adjustments('a1');
    expect(read).toHaveLength(1001);
    expect(read.at(-1)?.id).toBe('b0');
    expect(argsOf(calls, 'range')).toEqual(RANGES);
    expect(argsOf(calls, 'order').slice(0, 2)).toEqual([['effective_month'], ['id']]);
  });

  it('every page keeps to the signed-in person, and to earned commissions', async () => {
    const { db, calls } = fakeDb({
      assistant_commissions: twoPages(),
      assistant_adjustments: twoPages(),
    });
    await new MyRepo(db).commissions('a1');
    await new MyRepo(db).adjustments('a1');
    const mine = ['assistant_id', 'a1'];
    const earned = ['status', 'earned'];
    expect(argsOf(calls, 'eq')).toEqual([mine, earned, mine, earned, mine, mine]);
  });

  it('a page that fails is thrown, never a smaller sum', async () => {
    const failed = { error: { message: 'boom' } };
    const { db } = fakeDb({ assistant_commissions: [{ data: rows(MAX_ROWS, 'a') }, failed] });
    await expect(new MyRepo(db).commissions('a1')).rejects.toBeDefined();
  });
});
