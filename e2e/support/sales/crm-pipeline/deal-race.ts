import type { Sql } from 'postgres';
import type { Tx } from '../../core/rls';
import { gate, secondSession, dropChat } from '../../messaging/crm-contacts/race';

// Two real sessions for the deal race specs (migration 20261230000150 and 170): committed rows,
// removed by dropDeals.

type Write = (tx: Tx) => Promise<unknown>;

/** `held` runs and keeps its transaction open until `second` waits on it (or has finished). */
export async function race(sql: Sql, held: Write, second: Write): Promise<void> {
  const [taken, release] = [gate(), gate()];
  const first = sql.begin(async (tx) => {
    await held(tx);
    taken.open();
    await release.wait;
  });
  await Promise.race([taken.wait, first]);
  const other = secondSession(async (tx) => {
    await second(tx);
  });
  await other.blocked();
  release.open();
  await first;
  await other.run;
}

/** Removes the pipeline with its deals and stages, the phones' leads, chats and contacts. */
export async function dropDeals(
  sql: Sql,
  input: { pipeline: string; phones: readonly string[]; guardian?: string },
): Promise<void> {
  const guardian = input.guardian ?? null;
  const contacts = await sql<{ id: string }[]>`select d.contact_id as id from public.deals d
    where d.pipeline_id = ${input.pipeline} and d.contact_id is not null`;
  await sql`delete from public.deals where pipeline_id = ${input.pipeline}`;
  await sql`delete from public.pipeline_stages where pipeline_id = ${input.pipeline}`;
  await sql`delete from public.pipelines where id = ${input.pipeline}`;
  const ids = contacts.map((c) => c.id);
  await sql`delete from public.contact_merges where kept_id = any(${ids}::uuid[])`;
  for (const phone of input.phones) await dropChat(sql, phone);
  await sql`delete from public.contacts where id = any(${ids}::uuid[])`;
  await sql`delete from public.leads where phone_e164 = any(${[...input.phones]}::text[])`;
  await sql`delete from public.guardian_phones where guardian_id = ${guardian}`;
  await sql`delete from public.contacts where guardian_id = ${guardian}`;
  await sql`delete from public.guardians where id = ${guardian}`;
}
