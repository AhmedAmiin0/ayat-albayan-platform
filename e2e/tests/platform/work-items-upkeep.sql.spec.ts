import { expect, test } from '@playwright/test';
import { rolledBack } from '../../support/core/rls';
import { ask, endHold, finish, held, itemOf, PROBE } from '../../support/platform/work-items';

// The table's own upkeep (migration work_items: clean_work_items, work_health), and that no family,
// teacher or visitor reaches any of it.

test.describe('work items: upkeep and rights (SQL)', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('the nightly clean-up ends what is out of time and drops old rows', async () => {
    await rolledBack(async (tx) => {
      await finish(tx, await held(tx), { state: 'done' });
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

  test('a failed row goes after 90 days, not before', async () => {
    await rolledBack(async (tx) => {
      const failed = { state: 'failed', code: 'print_failed' };
      for (const subject of ['old', 'young']) await finish(tx, await held(tx, subject), failed);
      const ended = (key: string, days: number) =>
        tx`update public.work_items set ended_at = now() - make_interval(days => ${days})
           where key = ${key}`;
      await ended('old:1', 91);
      await ended('young:1', 89);
      await tx`select public.clean_work_items()`;
      const left = await tx`select key from public.work_items where kind = ${PROBE}`;
      expect(left).toEqual([{ key: 'young:1' }]);
    });
  });

  test('an item in hand is not ended for its age; once its hold is over it is', async () => {
    await rolledBack(async (tx) => {
      const item = await held(tx);
      await tx`update public.work_items set useful_until = now() - interval '1 hour'
        where id = ${item.id}`;
      await tx`select public.clean_work_items()`;
      expect(await itemOf(tx, 'a:1')).toMatchObject({ state: 'open', token: item.token });
      await endHold(tx, item.id);
      await tx`select public.clean_work_items()`;
      expect(await itemOf(tx, 'a:1')).toMatchObject({ state: 'stopped', code: 'too_late' });
    });
  });

  test('work_health counts per kind', async () => {
    await rolledBack(async (tx) => {
      await finish(tx, await held(tx, 'a'), { state: 'failed', code: 'print_failed' });
      await held(tx, 'b');
      await ask(tx, { subject: 'c', key: 'c:1' });
      await tx`update public.work_items set first_due_at = now() - interval '2 hours'
        where key = 'c:1'`;
      const oldest_due_at = (await itemOf(tx, 'c:1')).first_due_at;
      const rows = await tx`select * from public.work_health() where kind = ${PROBE}`;
      expect(rows).toEqual([{ kind: PROBE, waiting: 1, held: 1, failed: 1, oldest_due_at }]);
    });
  });

  test('due_work offers what is due and free, and holds nothing', async () => {
    await rolledBack(async (tx) => {
      await held(tx, 'a');
      const id = await ask(tx, { subject: 'b', key: 'b:1' });
      const offered = () => tx`select * from public.due_work(${[PROBE]}, 10)`;
      expect(await offered()).toEqual([{ id, kind: PROBE, tries: 0 }]);
      expect(await offered()).toHaveLength(1);
    });
  });

  test('many at once: says how many were new', async () => {
    await rolledBack(async (tx) => {
      await ask(tx, { subject: 'a', key: 'a:1' });
      const item = (key: string) => ({ kind: PROBE, subject: key, key, payload: { n: 1 } });
      const asked = tx.json([item('a:1'), item('b:1')]);
      const [row] = await tx`select public.enqueue_work_items(${asked}) as added`;
      expect(row).toEqual({ added: 1 });
      expect((await itemOf(tx, 'b:1')).due_at).toBeInstanceOf(Date);
    });
  });

  test('clients read no item and call no function', async () => {
    await rolledBack(async (tx) => {
      const [grants] = await tx`
        select c.relrowsecurity as rls,
          has_table_privilege('authenticated', 'public.work_items', 'select') as read,
          has_table_privilege('service_role', 'public.work_items', 'select') as counts,
          has_function_privilege('authenticated', 'public.claim_work(jsonb)', 'execute') as claim,
          has_function_privilege('anon', 'public.enqueue_work(text, text, text, jsonb, jsonb)',
            'execute') as ask
        from pg_class c where c.oid = 'public.work_items'::regclass`;
      expect(grants).toEqual({ rls: true, read: false, counts: true, claim: false, ask: false });
    });
  });
});
