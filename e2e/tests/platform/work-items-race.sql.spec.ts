import { expect, test } from '@playwright/test';
import type { Tx } from '../../support/core/rls';
import { withSql } from '../../support/core/schedule';
import { ask, claim } from '../../support/platform/work-items';

// Several processes at one lane (migration work_items: claim_work), each on its own connection.

/** Ten connections ask in the same moment, each for all it can get; how many items were taken. */
async function race({ items, atOnce }: { items: number; atOnce: number }): Promise<number> {
  const kind = 'probe.race';
  const keys = Array.from({ length: items }, (_, i) => `${kind}:${Date.now()}:${i}`);
  const own = <T>(run: (tx: Tx) => Promise<T>) => withSql((sql) => sql.begin(run));
  await own(async (tx) => {
    for (const key of keys) await ask(tx, { subject: key, key, kind });
  });
  try {
    const one = () => own((tx) => claim(tx, { kinds: [kind], atOnce, take: 10 }));
    return (await Promise.all(Array.from({ length: 10 }, one))).flat().length;
  } finally {
    await withSql((sql) => sql`delete from public.work_items where kind = ${kind}`);
  }
}

test.describe('work items: a lane over several processes (SQL)', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  for (const [items, atOnce, wins] of [
    [1, 10, 1],
    [5, 1, 1],
    [5, 3, 3],
  ] as const) {
    test(`ten processes at once, ${items} waiting, ${atOnce} allowed: ${wins} taken`, async () => {
      expect(await race({ items, atOnce })).toBe(wins);
    });
  }
});
