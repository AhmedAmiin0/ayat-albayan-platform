import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { Tx } from '../../core/rls';

// The develop bodies of crm_contacts_merge and crm_contact_absorb, and the rows they leave, for the
// spec that runs both bodies on one world (migration 20261230000170 adds only the deals part).

const MIGRATIONS = '../../../../packages/db/supabase/migrations/';

/** The newest develop body of `fn`, read from its phase 3 migration. */
export function developBody(file: string, fn: string): string {
  const sql = readFileSync(fileURLToPath(new URL(`${MIGRATIONS}${file}`, import.meta.url)), 'utf8');
  const start = sql.indexOf(`create or replace function public.${fn}(`);
  return sql.slice(start, sql.indexOf('end $$;', start) + 'end $$;'.length);
}

/** Every row outside deals that holds one of the contacts, the merges and this transaction's events. */
export async function contactState(tx: Tx, ids: readonly string[]): Promise<unknown[]> {
  const tables = await tx<{ t: string }[]>`select c.table_name as t
    from information_schema.columns c join information_schema.tables x
      on x.table_schema = c.table_schema and x.table_name = c.table_name
    where c.table_schema = 'public' and c.column_name = 'contact_id'
      and x.table_type = 'BASE TABLE' and c.table_name <> 'deals' order by 1`;
  const held = [];
  for (const { t } of tables) {
    const [r] = await tx<{ rows: unknown }[]>`select coalesce(jsonb_agg(to_jsonb(x)
      order by to_jsonb(x)::text), '[]') as rows from ${tx(`public.${t}`)} x
      where x.contact_id::text = any(${[...ids]}::text[])`;
    held.push([t, r?.rows]);
  }
  const [rest] = await tx<{ contacts: unknown; merges: unknown; events: unknown }[]>`select
    (select jsonb_agg(to_jsonb(c) order by c.id) from public.contacts c
      where c.id = any(${[...ids]}::uuid[])) as contacts,
    (select jsonb_agg(to_jsonb(m) - 'id' || jsonb_build_object('snapshot', m.snapshot - 'deals')
      order by m.merged_id) from public.contact_merges m
      where m.kept_id = any(${[...ids]}::uuid[]) or m.merged_id = any(${[...ids]}::uuid[])) as merges,
    (select jsonb_agg(jsonb_build_array(e.kind, e.payload) order by e.kind, e.payload::text)
      from public.domain_events e where e.occurred_at = now()
        and e.kind <> 'deal.stage_changed') as events`;
  return [...held, rest];
}

const UNDO = new Error('undo');

/** Runs `work` (after installing `body`, when given) and answers the rows it left, then undoes it. */
export async function stateAfter(
  tx: Tx,
  input: { body: string | null; ids: readonly string[] },
  work: (tx: Tx) => Promise<unknown>,
): Promise<unknown[]> {
  let state: unknown[] = [];
  await tx
    .savepoint(async (sp) => {
      if (input.body !== null) await sp.unsafe(input.body);
      await work(sp);
      state = await contactState(sp, input.ids);
      throw UNDO;
    })
    .catch((e: unknown) => {
      if (e !== UNDO) throw e;
    });
  return state;
}
