import { expect, test } from '@playwright/test';
import { withSql } from '../../support/core/schedule';

// Migration 20270102000230 under two real sessions (committed runs, deleted at the end): two
// workers claiming at once each get a run once, and two starts for one contact at once leave one
// open run. Its runs fall due tomorrow, so the API's own job never claims them. Database only;
// nothing is sent.

test.describe('crm automation runs under two sessions', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('two claims share the due runs, never the same run', async () => {
    await withSql(async (sql) => {
      const [a] = await sql<{ id: string; version: string }[]>`with a as (
          insert into public.crm_automations (name, draft) values ('e2e race', '{}'::jsonb)
          returning id), v as (
          insert into public.crm_automation_versions (automation_id, no, trigger_kind, trigger,
            steps) select id, 1, 'message', '{}'::jsonb, '[]'::jsonb from a returning id)
        select a.id, v.id as version from a, v`;
      if (!a) throw new Error('automation not written');
      try {
        await sql`insert into public.crm_automation_runs (automation_id, version_id, contact_id,
            event_key, next_step, due_at, once)
          select ${a.id}, ${a.version}, gen_random_uuid(), 'race:' || g, 'w',
            now() + interval '1 day', false
          from generate_series(1, 30) g`;
        const claim = () =>
          withSql(
            (s) => s<{ run_id: string; automation_id: string }[]>`select run_id, automation_id
          from public.crm_automation_claim(20, now() + interval '2 days')`,
          );
        const [one, two] = await Promise.all([claim(), claim()]);
        const ids = [...one, ...two].filter((r) => r.automation_id === a.id).map((r) => r.run_id);
        expect(new Set(ids).size).toBe(ids.length);
        expect(ids.length).toBe(30);
      } finally {
        // A published version is frozen, so the automation stays behind, off and without runs.
        await sql`delete from public.crm_automation_runs where automation_id = ${a.id}`;
      }
    });
  });

  test('two starts for one contact at once leave one open run', async () => {
    await withSql(async (sql) => {
      const [a] = await sql<{ id: string; version: string }[]>`with a as (
          insert into public.crm_automations (name, draft, once) values ('e2e race 2', '{}'::jsonb, false)
          returning id), v as (
          insert into public.crm_automation_versions (automation_id, no, trigger_kind, trigger,
            steps) select id, 1, 'message', '{}'::jsonb, '[]'::jsonb from a returning id)
        select a.id, v.id as version from a, v`;
      if (!a) throw new Error('automation not written');
      try {
        const start = (key: string) =>
          withSql(
            (s) => s`insert into public.crm_automation_runs
            (automation_id, version_id, contact_id, event_key, next_step, due_at, once)
          values (${a.id}, ${a.version}, '00000000-0000-4000-8000-0000000774a1', ${key}, 'w', now(), false)
          on conflict do nothing`,
          );
        await Promise.all([start('one'), start('two')]);
        const [n] = await sql<{ n: number }[]>`select count(*)::int as n
          from public.crm_automation_runs where automation_id = ${a.id}`;
        expect(n?.n).toBe(1);
      } finally {
        // A published version is frozen, so the automation stays behind, off and without runs.
        await sql`delete from public.crm_automation_runs where automation_id = ${a.id}`;
      }
    });
  });
});
