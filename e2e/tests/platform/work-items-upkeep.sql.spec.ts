import { expect, test } from '@playwright/test';
import { rolledBack } from '../../support/core/rls';
import { ask, finish, held, PROBE } from '../../support/platform/work-items';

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
