import { expect, test } from '@playwright/test';
import type { Tx } from '../../support/core/rls';
import { withSql } from '../../support/core/schedule';
import { ask, claim, endHold, finish, itemOf } from '../../support/platform/work-items';
import type { Item } from '../../support/platform/work-items.types';

// Several processes at one lane (migration work_items: claim_work, finish_work), each on its own
// connection. What one commits the others see, so these rows are deleted at the end.

const KIND = 'probe.race';
const LANE = { kinds: [KIND], atOnce: 9 };

const own = <T>(run: (tx: Tx) => Promise<T>) => withSql((sql) => sql.begin(run));

const askFor = (tx: Tx, subject: string, key: string) => ask(tx, { subject, key, kind: KIND });

/** On a connection of its own; an answer that has to wait for another one is an error. */
const claimAtOnce = () =>
  own(async (tx) => {
    await tx`set local lock_timeout = '3s'`;
    return claim(tx, LANE);
  });

/** Ten connections ask in the same moment, each for all it can get; how many items were taken. */
async function race({ items, atOnce }: { items: number; atOnce: number }): Promise<number> {
  await own(async (tx) => {
    for (let n = 0; n < items; n += 1) await askFor(tx, String(n), String(n));
  });
  const one = () => own((tx) => claim(tx, { ...LANE, atOnce, take: 10 }));
  return (await Promise.all(Array.from({ length: 10 }, one))).flat().length;
}

async function taken(tx: Tx): Promise<Item> {
  const [item] = await claim(tx, LANE);
  if (!item) throw new Error('nothing claimed');
  return item;
}

/** How many other processes wait for a row that this transaction holds. */
async function waiting(tx: Tx): Promise<number> {
  const rows = await tx`select distinct pid from pg_locks
    where not granted and pg_backend_pid() = any(pg_blocking_pids(pid))`;
  return rows.length;
}

test.describe('work items: a lane over several processes (SQL)', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );
  test.afterEach(() => withSql((sql) => sql`delete from public.work_items where kind = ${KIND}`));

  for (const [items, atOnce, wins] of [
    [1, 10, 1],
    [5, 1, 1],
    [5, 3, 3],
  ] as const) {
    test(`ten processes at once, ${items} waiting, ${atOnce} allowed: ${wins} taken`, async () => {
      expect(await race({ items, atOnce })).toBe(wins);
    });
  }

  test('a claim keeps the lane for others until its commit, not as long as it is connected', async () => {
    await own((tx) => askFor(tx, 'a', 'a:1'));
    await withSql(async (sql) => {
      expect(await sql.begin((tx) => claim(tx, { ...LANE, atOnce: 1 }))).toHaveLength(1);
      expect(await claimAtOnce()).toHaveLength(0);
    });
  });

  test('an item that is being replaced is passed over, without waiting for the change', async () => {
    await own((tx) => askFor(tx, 'a', 'a:1'));
    await own(async (change) => {
      await askFor(change, 'a', 'a:2');
      expect(await claimAtOnce()).toHaveLength(0);
    });
    expect((await own((tx) => claim(tx, LANE))).map((i) => i.key)).toEqual(['a:2']);
  });

  test('an end that comes while another process takes the item over is too late', async () => {
    const first = await own(async (tx) => {
      await askFor(tx, 'a', 'a:1');
      return taken(tx);
    });
    await own((tx) => endHold(tx, first.id));
    const { second, late } = await own(async (tx) => {
      const next = await taken(tx);
      const end = own((other) => finish(other, first, { state: 'done' }));
      await expect.poll(() => waiting(tx)).toBe(1);
      return { second: next, late: { end } };
    });
    expect(await late.end).toBe(false);
    const now = await own((tx) => itemOf(tx, 'a:1', KIND));
    expect(now).toMatchObject({ state: 'open', token: second.token });
  });
});
