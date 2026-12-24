import { expect, test } from '@playwright/test';
import { rolledBack } from '../../support/core/rls';
import { withSql } from '../../support/core/schedule';
import { ask, claim, endHold, itemOf, PROBE, SECOND } from '../../support/platform/work-items';

// The work queue (migration work_items) against the real database: one item per key, the newest of
// a subject wins, and of several claims at once only as many win as the lane allows.

test.describe('work items: asking and claiming (SQL)', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('the same key again adds nothing', async () => {
    await rolledBack(async (tx) => {
      expect(await ask(tx, { subject: 'a', key: 'a:1' })).not.toBeNull();
      expect(await ask(tx, { subject: 'a', key: 'a:1' })).toBeNull();
      expect(await itemOf(tx, 'a:1')).toMatchObject({ state: 'open', tries: 0, token: null });
    });
  });

  test('a change that is undone leaves no item', async () => {
    const key = `undone:${Date.now()}`;
    await rolledBack(async (tx) => {
      await ask(tx, { subject: key, key });
      expect((await itemOf(tx, key)).state).toBe('open');
    });
    const left = await withSql((sql) => sql`select 1 from public.work_items where key = ${key}`);
    expect(left).toHaveLength(0);
  });

  test('a newer item replaces an older one that nobody holds, and never one in hand', async () => {
    await rolledBack(async (tx) => {
      await ask(tx, { subject: 'a', key: 'a:1' });
      await ask(tx, { subject: 'a', key: 'a:2' });
      expect(await itemOf(tx, 'a:1')).toMatchObject({ state: 'stopped', code: 'replaced' });
      const [held] = await claim(tx);
      expect(held?.key).toBe('a:2');
      await ask(tx, { subject: 'a', key: 'a:3' });
      expect(await itemOf(tx, 'a:2')).toMatchObject({ state: 'open', token: held?.token });
    });
  });

  test('two items of one subject are never held together', async () => {
    await rolledBack(async (tx) => {
      await ask(tx, { subject: 'a', key: 'a:1' });
      await claim(tx, { atOnce: 5 });
      await ask(tx, { subject: 'a', key: 'a:2' });
      await ask(tx, { subject: 'b', key: 'b:1' });
      const taken = await claim(tx, { atOnce: 5, take: 5 });
      expect(taken.map((i) => i.key)).toEqual(['b:1']);
    });
  });

  test('a claim counts the start, holds the item, and gives it back when the hold ends', async () => {
    await rolledBack(async (tx) => {
      await ask(tx, { subject: 'a', key: 'a:1' });
      const [first] = await claim(tx, { atOnce: 5 });
      expect(first).toMatchObject({ key: 'a:1', tries: 1 });
      expect(await claim(tx, { atOnce: 5 })).toHaveLength(0);
      await endHold(tx, first?.id ?? '');
      const [second] = await claim(tx, { atOnce: 5 });
      expect(second).toMatchObject({ key: 'a:1', tries: 2 });
      expect(second?.token).not.toBe(first?.token);
    });
  });

  test('at_once is the limit of the lane, whatever is asked for', async () => {
    await rolledBack(async (tx) => {
      for (const n of ['1', '2', '3', '4']) await ask(tx, { subject: n, key: n });
      expect(await claim(tx, { atOnce: 2, take: 9 })).toHaveLength(2);
      expect(await claim(tx, { atOnce: 2, take: 9 })).toHaveLength(0);
      expect(await claim(tx, { atOnce: 3, take: 9 })).toHaveLength(1);
    });
  });

  test('the first kind goes first, also when it came last', async () => {
    await rolledBack(async (tx) => {
      await ask(tx, { subject: 'a', key: 'a:1', kind: SECOND });
      await ask(tx, { subject: 'b', key: 'b:1' });
      const [next] = await claim(tx, { kinds: [PROBE, SECOND] });
      expect(next?.kind).toBe(PROBE);
    });
  });

  test('a kind that is not named, an item not due and one out of time all wait', async () => {
    await rolledBack(async (tx) => {
      await ask(tx, { subject: 'a', key: 'a:1', kind: SECOND });
      await ask(tx, { subject: 'b', key: 'b:1', dueAt: '2099-01-01T00:00:00Z' });
      await ask(tx, { subject: 'c', key: 'c:1' });
      await tx`update public.work_items set useful_until = now() where key = 'c:1'`;
      expect(await claim(tx, { atOnce: 5, take: 5 })).toHaveLength(0);
      const offered = await tx`select * from public.due_work(${[PROBE]}, 10)`;
      expect(offered).toHaveLength(0);
    });
  });

  test('with an id only that item is claimed', async () => {
    await rolledBack(async (tx) => {
      await ask(tx, { subject: 'a', key: 'a:1' });
      const id = (await ask(tx, { subject: 'b', key: 'b:1' })) ?? '';
      expect((await claim(tx, { id, atOnce: 5, take: 5 })).map((i) => i.key)).toEqual(['b:1']);
      expect(await claim(tx, { id, atOnce: 5, take: 5 })).toHaveLength(0);
    });
  });

  test('ten claims at once on one item: one wins', async () => {
    const key = `race:${Date.now()}`;
    const kinds = ['probe.race'];
    await withSql((sql) => sql.begin((tx) => ask(tx, { subject: key, key, kind: 'probe.race' })));
    try {
      const wide = { kinds, atOnce: 10, take: 10 };
      const one = () => withSql((sql) => sql.begin((tx) => claim(tx, wide)));
      const all = await Promise.all(Array.from({ length: 10 }, one));
      expect(all.flat().filter((i) => i.key === key)).toHaveLength(1);
    } finally {
      await withSql((sql) => sql`delete from public.work_items where key = ${key}`);
    }
  });
});
