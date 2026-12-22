import type { Tx } from '../../core/rls';

// SQL helpers for the contacts specs (docs/77-crm-contacts-plan, migrations 20261229000100-180),
// called with the service role's rights (the spec's owner connection).

/** The contact a phone's WhatsApp identity points at. */
export async function contactIdOf(tx: Tx, phone: string): Promise<string> {
  const [i] = await tx<{ id: string }[]>`select contact_id as id from public.contact_identities
    where channel = 'whatsapp' and external_id = ${phone}`;
  if (!i) throw new Error(`no identity for ${phone}`);
  return i.id;
}

/** A lead row as the webhook writes it; the record trigger gives it a contact. */
export async function lead(
  tx: Tx,
  input: { phone: string; name?: string; owner?: string },
): Promise<string> {
  const [l] = await tx<{ id: string }[]>`insert into public.leads (phone_e164, name, assigned_to)
    values (${input.phone}, ${input.name ?? 'عميل تجريبي'}, ${input.owner ?? null}) returning id`;
  if (!l) throw new Error('lead not written');
  return l.id;
}

/** A guardian with only a main number (mirrored into guardian_phones). */
export async function guardian(tx: Tx, input: { phone: string; name: string }): Promise<string> {
  const [g] = await tx<{ id: string }[]>`insert into public.guardians (name, phone_e164, tz)
    values (${input.name}, ${input.phone}, 'Asia/Riyadh') returning id`;
  if (!g) throw new Error('guardian not written');
  return g.id;
}

export async function newTag(tx: Tx, name: string): Promise<string> {
  const [t] = await tx<{ id: string }[]>`insert into public.tags (name) values (${name})
    returning id`;
  if (!t) throw new Error('tag not written');
  return t.id;
}

export async function newField(tx: Tx, name: string): Promise<string> {
  const [f] = await tx<{ id: string }[]>`insert into public.custom_fields (name, kind)
    values (${name}, 'text') returning id`;
  if (!f) throw new Error('field not written');
  return f.id;
}

/** The contact's value of each field, by field id. */
export async function valuesOf(tx: Tx, contact: string): Promise<Record<string, string>> {
  const rows = await tx<{ field_id: string; value: string }[]>`select field_id, value
    from public.contact_field_values where contact_id = ${contact}`;
  return Object.fromEntries(rows.map((r) => [r.field_id, r.value]));
}

export async function tagsOf(tx: Tx, contact: string): Promise<string[]> {
  const rows = await tx<{ tag_id: string }[]>`select tag_id from public.contact_tags
    where contact_id = ${contact} order by tag_id`;
  return rows.map((r) => r.tag_id);
}

/** The domain events of one kind whose payload carries these key/values. */
export async function eventsOf(
  tx: Tx,
  input: { kind: string; payload: Record<string, string> },
): Promise<{ id: string }[]> {
  return tx<{ id: string }[]>`select id from public.domain_events
    where kind = ${input.kind} and payload @> ${tx.json(input.payload)}::jsonb
    order by occurred_at, id`;
}

interface Counts {
  all_count: number;
  leads: number;
  guardians: number;
  unowned: number;
}

export async function countsOf(tx: Tx, viewer: string): Promise<Counts> {
  const [c] = await tx<Counts[]>`select all_count, leads, guardians, unowned
    from public.crm_contacts_counts(${viewer}::uuid)`;
  if (!c) throw new Error('no counts row');
  return c;
}

/** Which of `ids` the viewer may see (crm_contacts_visible with p_ids), in id order. */
export async function visibleOf(
  tx: Tx,
  input: { viewer: string; ids: readonly string[] },
): Promise<string[]> {
  const rows = await tx<{ contact_id: string }[]>`select contact_id
    from public.crm_contacts_visible(${input.viewer}::uuid, ${[...input.ids]}::uuid[])
    order by contact_id`;
  return rows.map((r) => r.contact_id);
}

export async function rowCount(tx: Tx, table: string): Promise<number> {
  const [r] = await tx<{ n: number }[]>`select count(*)::int as n from ${tx('public.' + table)}`;
  return r?.n ?? 0;
}
