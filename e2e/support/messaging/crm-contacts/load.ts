import type { Tx } from '../../core/rls';

// 5,000 generated contacts for the plan spec, written straight into the tables inside the
// spec's rolled-back transaction: a number (+966500008nnnn), a closed chat, a tag on every 50th,
// a field value on every 100th and an Instagram handle on every 10th.

export const LOAD = 5000;

export async function loadContacts(tx: Tx, input: { tag: string; field: string }): Promise<void> {
  await tx`insert into public.contacts (id, display_name)
    select md5('e2e-contacts-load:' || g)::uuid, 'e2e-load-' || lpad(g::text, 4, '0')
    from generate_series(1, ${LOAD}::int) g`;
  await tx`insert into public.contact_identities (contact_id, channel, external_id)
    select md5('e2e-contacts-load:' || g)::uuid, 'whatsapp', '+966500008' || lpad(g::text, 4, '0')
    from generate_series(1, ${LOAD}::int) g`;
  await tx`insert into public.conversations (channel, external_id, contact_id, status)
    select 'whatsapp', '+966500008' || lpad(g::text, 4, '0'),
      md5('e2e-contacts-load:' || g)::uuid, 'closed'
    from generate_series(1, ${LOAD}::int) g`;
  await tx`insert into public.contact_tags (contact_id, tag_id)
    select md5('e2e-contacts-load:' || g)::uuid, ${input.tag}::uuid
    from generate_series(1, ${LOAD}::int, 50) g`;
  await tx`insert into public.contact_field_values (contact_id, field_id, value)
    select md5('e2e-contacts-load:' || g)::uuid, ${input.field}::uuid, 'v' || g
    from generate_series(1, ${LOAD}::int, 100) g`;
  await tx`insert into public.contact_handles (contact_id, channel, handle)
    select md5('e2e-contacts-load:' || g)::uuid, 'instagram', 'e2e.load.' || g
    from generate_series(1, ${LOAD}::int, 10) g`;
  await tx`analyze public.contacts, public.contact_identities, public.conversations,
    public.contact_tags, public.contact_field_values, public.contact_handles`;
}

/** The plan as text, printed so it shows in the CI log. */
export async function planOf(tx: Tx, input: { label: string; query: string }): Promise<string> {
  const rows = await tx.unsafe<{ 'QUERY PLAN': string }[]>(`explain ${input.query}`);
  const text = rows.map((r) => r['QUERY PLAN']).join('\n');
  console.log(`${input.label}:\n${text}`);
  return text;
}

/** EXPLAIN ANALYZE's execution time in milliseconds. */
export async function runMs(tx: Tx, input: { label: string; query: string }): Promise<number> {
  const text = await planOf(tx, { label: input.label, query: `(analyze) ${input.query}` });
  const ms = /Execution Time: ([\d.]+) ms/.exec(text)?.[1];
  if (!ms) throw new Error(`no execution time for ${input.label}`);
  return Number(ms);
}
