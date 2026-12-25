import type { Tx } from '../../core/rls';
import { contactIdOf, guardian, lead } from '../crm-contacts/rows';

// SQL helpers for the campaigns specs (docs/77-crm-campaigns-plan, migrations 20270102000100-
// 160), called with the service role's rights. Phones are invented.

export const SENDER_PHONE = '+966500072900';
export const TEMPLATE = 'e2e_campaign_offer';

/** A zone whose wall clock reads about noon now, so rest hours never decide a spec. */
export async function noonZone(tx: Tx): Promise<string> {
  const [z] = await tx<{ zone: string }[]>`select 'Etc/GMT' || case
      when h > 0 then '-' || h else '+' || abs(h) end as zone
    from (select (12 - extract(hour from now() at time zone 'UTC'))::int as raw) r,
      lateral (select case when r.raw > 12 then r.raw - 24 when r.raw < -12 then r.raw + 24
        else r.raw end as h) x`;
  if (!z) throw new Error('no zone');
  return z.zone;
}

/** A sending number of the chat line and an approved marketing template; answers its id. */
export async function sender(tx: Tx): Promise<string> {
  const [n] = await tx<{ id: string }[]>`insert into public.wa_numbers
    (label, purpose, phone_number_id, display_phone_e164)
    values ('e2e campaigns', 'chat', 'e2e-campaign-pnid', ${SENDER_PHONE}) returning id`;
  if (!n) throw new Error('no number');
  await tx`insert into public.message_templates (key, meta_name, language, category, body_ar,
    params, status, line)
    values (${TEMPLATE}, ${TEMPLATE}, 'ar', 'marketing', 'السلام عليكم {{1}}',
      ${tx.json(['first_name'])}, 'approved', 'chat')
    on conflict (key) do update set status = 'approved', category = 'marketing'`;
  return n.id;
}

/** A lead who wrote to us, in a zone at noon; answers its contact id. */
export async function newClient(tx: Tx, phone: string): Promise<string> {
  const id = await lead(tx, { phone, name: 'عميل الحملة' });
  await tx`update public.leads set tz = ${await noonZone(tx)} where id = ${id}`;
  await tx`insert into public.messages (direction, phone_e164, body, created_at)
    values ('inbound', ${phone}, 'مرحبا', now() - interval '3 days')`;
  return contactIdOf(tx, phone);
}

/** A family who wrote to us; answers its contact id. */
export async function family(tx: Tx, phone: string): Promise<string> {
  await guardian(tx, { phone, name: 'أسرة الحملة' });
  await tx`insert into public.messages (direction, phone_e164, body, created_at)
    values ('inbound', ${phone}, 'مرحبا', now() - interval '3 days')`;
  return contactIdOf(tx, phone);
}

/** A draft to these people with every field set; answers its id. */
export async function draft(
  tx: Tx,
  input: { senderId: string; people: string[]; families?: boolean },
): Promise<string> {
  const audience = {
    source: { kind: 'people', contact_ids: input.people },
    include: { families: input.families ?? false, never_wrote: false },
  };
  const params = { 1: { source: 'first_name', fallback: 'أخي الكريم' } };
  const [b] = await tx<{ id: string }[]>`insert into public.crm_broadcasts
    (sender_key, template_key, params, audience)
    values (${input.senderId}, ${TEMPLATE}, ${tx.json(params)}, ${tx.json(audience)})
    returning id`;
  if (!b) throw new Error('no campaign');
  return b.id;
}

interface Counts {
  total: number;
  left_out: Record<string, number>;
}

/** The counts the review shows (an admin viewer). */
export async function previewOf(tx: Tx, viewer: string, id: string): Promise<Counts> {
  const [p] = await tx<{ p: Counts }[]>`select public.crm_broadcast_preview(${viewer}, ${id}) p`;
  if (!p) throw new Error('no preview');
  return p.p;
}

export async function move(
  tx: Tx,
  input: { id: string; from: string; to: string; version: number; seen?: unknown },
): Promise<{ changed: boolean; code?: string; state?: string; version?: number }> {
  const seen = tx.json((input.seen ?? {}) as never);
  const [r] = await tx<{ r: { changed: boolean; code?: string } }[]>`select
    public.crm_broadcast_move(${input.id}, null, ${input.from}, ${input.to}, ${input.version},
      ${seen}) r`;
  if (!r) throw new Error('no answer');
  return r.r;
}

/** One pass of the job; the room is generous so only the rules decide. */
export async function slice(tx: Tx, senderId: string): Promise<unknown> {
  const p = {
    day_start: new Date(Date.now() - 3_600_000).toISOString(),
    rooms: { [senderId]: 250 },
  };
  const [r] = await tx<{ r: unknown }[]>`select public.crm_broadcast_slice(${tx.json(p)}) r`;
  return r?.r;
}

export async function rowsOf(tx: Tx, id: string): Promise<{ phone_e164: string }[]> {
  return tx<{ phone_e164: string }[]>`select phone_e164 from public.messages
    where origin_id = ${id} and origin_kind = 'broadcast' and send_lane = 'slow'
      and line = 'chat' order by phone_e164`;
}
