import { expect, test } from '@playwright/test';
import { rolledBack, type Tx } from '../../support/core/rls';
import { ask, claim, PROBE } from '../../support/platform/work-items';

// Inside one kind the item that waits longest goes first (migration work_items): claim_work hands
// it out, and due_work offers in the same order.

const minutesAgo = (n: number) => new Date(Date.now() - n * 60_000).toISOString();

const offered = async (tx: Tx) => {
  const rows = await tx<{ key: string }[]>`
    select w.key from public.due_work(${[PROBE]}, 10) with ordinality as d(id, kind, tries, place)
    join public.work_items w on w.id = d.id order by d.place`;
  return rows.map((r) => r.key);
};

/** One at a time, so each claim has to choose. */
async function claimed(tx: Tx, times: number) {
  const keys: string[] = [];
  for (let n = 0; n < times; n += 1) {
    const [next] = await claim(tx, { atOnce: 9 });
    keys.push(next?.key ?? 'nothing');
  }
  return keys;
}

test.describe('work items: the order inside one kind (SQL)', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('the item that is due longest goes first, not the one that was asked for first', async () => {
    await rolledBack(async (tx) => {
      await ask(tx, { subject: 'second', key: 'second', dueAt: minutesAgo(20) });
      await ask(tx, { subject: 'third', key: 'third', dueAt: minutesAgo(10) });
      await ask(tx, { subject: 'first', key: 'first', dueAt: minutesAgo(30) });
      expect(await offered(tx)).toEqual(['first', 'second', 'third']);
      expect(await claimed(tx, 3)).toEqual(['first', 'second', 'third']);
    });
  });

  test('of two due at the same moment the one asked for first goes first', async () => {
    await rolledBack(async (tx) => {
      const dueAt = minutesAgo(10);
      await ask(tx, { subject: 'first', key: 'first', dueAt });
      await ask(tx, { subject: 'second', key: 'second', dueAt });
      // Written again, the first row lies behind the second one: reading order gives no help.
      await tx`update public.work_items set waits = 1 where key = 'first'`;
      expect(await offered(tx)).toEqual(['first', 'second']);
      expect(await claimed(tx, 2)).toEqual(['first', 'second']);
    });
  });
});
