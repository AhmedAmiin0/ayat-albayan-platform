import { expect, test } from '@playwright/test';
import { rolledBack, type Tx } from '../../support/core/rls';
import { ask, claim, offered, PROBE, SECOND } from '../../support/platform/work-items';

// The first kind goes first, and inside a kind the item that waits longest (migration work_items):
// claim_work hands it out, and due_work offers in the same order.

const minutesAgo = (n: number) => new Date(Date.now() - n * 60_000).toISOString();

/** One at a time, so each claim has to choose. */
async function claimed(tx: Tx, times: number, kinds = [PROBE]) {
  const keys: string[] = [];
  for (let n = 0; n < times; n += 1) {
    const [next] = await claim(tx, { kinds, atOnce: 9 });
    keys.push(next?.key ?? 'nothing');
  }
  return keys;
}

/** Rows come as they lie in the table, so nothing but the function itself puts them in order. */
async function withoutIndexes(tx: Tx) {
  await tx`set local enable_indexscan = off`;
  await tx`set local enable_indexonlyscan = off`;
  await tx`set local enable_bitmapscan = off`;
}

test.describe('work items: the order (SQL)', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('the first kind goes first, also when it came last', async () => {
    await rolledBack(async (tx) => {
      await ask(tx, { subject: 'a', key: 'a:1', kind: SECOND });
      await ask(tx, { subject: 'b', key: 'b:1' });
      const [next] = await claim(tx, { kinds: [PROBE, SECOND] });
      expect(next?.kind).toBe(PROBE);
    });
  });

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
      // Written again, the first row lies behind the second one.
      await tx`update public.work_items set waits = 1 where key = 'first'`;
      await withoutIndexes(tx);
      expect(await offered(tx)).toEqual(['first', 'second']);
      expect(await claimed(tx, 2)).toEqual(['first', 'second']);
    });
  });

  test('the first kind goes first, also when the other one is due longer', async () => {
    await rolledBack(async (tx) => {
      const kinds = [PROBE, SECOND];
      await ask(tx, { subject: 'a', key: 'other', kind: SECOND, dueAt: minutesAgo(20) });
      await ask(tx, { subject: 'b', key: 'first', dueAt: minutesAgo(10) });
      expect(await offered(tx, kinds)).toEqual(['first', 'other']);
      expect(await claimed(tx, 2, kinds)).toEqual(['first', 'other']);
    });
  });

  test('taken together they come back the first kind first, then as they were asked for', async () => {
    await rolledBack(async (tx) => {
      await ask(tx, { subject: 'a', key: 'other', kind: SECOND });
      for (const key of ['first', 'second']) await ask(tx, { subject: key, key });
      const taken = await claim(tx, { kinds: [PROBE, SECOND], atOnce: 9, take: 9 });
      expect(taken.map((i) => i.key)).toEqual(['first', 'second', 'other']);
    });
  });
});
