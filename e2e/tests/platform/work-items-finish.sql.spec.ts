import { randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';
import { rolledBack, type Tx } from '../../support/core/rls';
import {
  ask,
  claim,
  failedEvents,
  finish,
  itemOf,
  PROBE,
  type Result,
} from '../../support/platform/work-items';

// How a claimed item ends or waits again (migration work_items: finish_work, clean_work_items,
// work_health), and that no family, teacher or visitor reaches any of it.

const DAY_MS = 86_400_000;

/** One item, claimed once. */
async function held(tx: Tx, subject = 'a') {
  await ask(tx, { subject, key: `${subject}:1` });
  const [item] = await claim(tx, { atOnce: 9 });
  if (!item) throw new Error('nothing claimed');
  return item;
}

async function ended(tx: Tx, result: Result) {
  const item = await held(tx);
  expect(await finish(tx, item, result)).toBe(true);
  return itemOf(tx, 'a:1');
}

test.describe('work items: finishing (SQL)', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('done ends it, and a second end changes nothing', async () => {
    await rolledBack(async (tx) => {
      const item = await held(tx);
      expect(await finish(tx, item, { state: 'done' })).toBe(true);
      expect(await finish(tx, item, { state: 'failed', code: 'late' })).toBe(false);
      expect(await itemOf(tx, 'a:1')).toMatchObject({ state: 'done', code: null, token: null });
      expect(await failedEvents(tx, 'a')).toHaveLength(0);
    });
  });

  test('a token that is not the present one changes nothing', async () => {
    await rolledBack(async (tx) => {
      const item = await held(tx);
      expect(await finish(tx, { id: item.id, token: randomUUID() }, { state: 'done' })).toBe(false);
      expect(await itemOf(tx, 'a:1')).toMatchObject({ state: 'open', token: item.token });
    });
  });

  test('failed keeps its code and writes one event with ids only', async () => {
    await rolledBack(async (tx) => {
      const item = await ended(tx, { state: 'failed', code: 'print_failed' });
      expect(item).toMatchObject({ state: 'failed', code: 'print_failed', tries: 1 });
      expect((await failedEvents(tx, 'a')).map((e) => e.payload)).toEqual([
        { item_id: Number(item.id), kind: PROBE, subject: 'a' },
      ]);
    });
  });

  test('retry used a try; later and returned give it back', async () => {
    await rolledBack(async (tx) => {
      const retry = await ended(tx, { state: 'retry', code: 'threw', wait_ms: 60_000 });
      expect(retry).toMatchObject({ state: 'open', tries: 1, waits: 0, token: null });
      expect(retry.due_at.getTime()).toBeGreaterThan(retry.first_due_at.getTime() + 50_000);
      const later = await held(tx, 'b');
      await finish(tx, later, { state: 'later', code: 'busy', wait_ms: 30_000 });
      expect(await itemOf(tx, 'b:1')).toMatchObject({ tries: 0, waits: 1, code: 'busy' });
      const back = await held(tx, 'c');
      await finish(tx, back, { state: 'returned' });
      expect(await itemOf(tx, 'c:1')).toMatchObject({ tries: 0, waits: 0, token: null });
      expect((await claim(tx, { atOnce: 9 })).map((i) => i.key)).toEqual(['c:1']);
    });
  });

  test('planned waits for its time, and its age starts there', async () => {
    await rolledBack(async (tx) => {
      const due = '2099-01-01T00:00:00.000Z';
      const item = await ended(tx, { state: 'planned', due_at: due });
      expect(item).toMatchObject({ state: 'open', tries: 0 });
      expect(item.due_at.toISOString()).toBe(due);
      expect(item.first_due_at.toISOString()).toBe(due);
      expect(item.useful_until.getTime()).toBe(Date.parse(due) + 14 * DAY_MS);
    });
  });

  test('not done while a newer one waits: replaced, without an event', async () => {
    await rolledBack(async (tx) => {
      const old = await held(tx);
      await ask(tx, { subject: 'a', key: 'a:2' });
      expect(await finish(tx, old, { state: 'failed', code: 'print_failed' })).toBe(true);
      expect(await itemOf(tx, 'a:1')).toMatchObject({ state: 'stopped', code: 'replaced' });
      expect(await failedEvents(tx, 'a')).toHaveLength(0);
      expect((await claim(tx)).map((i) => i.key)).toEqual(['a:2']);
    });
  });

  test('the nightly clean-up ends what is out of time and drops old rows', async () => {
    await rolledBack(async (tx) => {
      await ended(tx, { state: 'done' });
      await finish(tx, await held(tx, 'b'), { state: 'failed', code: 'print_failed' });
      await ask(tx, { subject: 'c', key: 'c:1' });
      await tx`update public.work_items set ended_at = now() - interval '8 days'
        where kind = ${PROBE} and state in ('done', 'failed')`;
      await tx`update public.work_items set useful_until = now() where key = 'c:1'`;
      await tx`select public.clean_work_items()`;
      const left = await tx<{ key: string; code: string | null }[]>`
        select key, code from public.work_items where kind = ${PROBE} order by key`;
      expect(left).toEqual([
        { key: 'b:1', code: 'print_failed' },
        { key: 'c:1', code: 'too_late' },
      ]);
    });
  });

  test('work_health counts per kind', async () => {
    await rolledBack(async (tx) => {
      await finish(tx, await held(tx, 'a'), { state: 'failed', code: 'print_failed' });
      await held(tx, 'b');
      await ask(tx, { subject: 'c', key: 'c:1' });
      const rows = await tx`select * from public.work_health() where kind = ${PROBE}`;
      expect(rows).toEqual([expect.objectContaining({ waiting: 1, held: 1, failed: 1 })]);
    });
  });

  test('clients read no item and call no function', async () => {
    await rolledBack(async (tx) => {
      const [grants] = await tx`
        select c.relrowsecurity as rls,
          has_table_privilege('authenticated', 'public.work_items', 'select') as read,
          has_function_privilege('authenticated', 'public.claim_work(jsonb)', 'execute') as claim,
          has_function_privilege('anon', 'public.enqueue_work(text, text, text, jsonb, jsonb)',
            'execute') as ask
        from pg_class c where c.oid = 'public.work_items'::regclass`;
      expect(grants).toEqual({ rls: true, read: false, claim: false, ask: false });
    });
  });
});
