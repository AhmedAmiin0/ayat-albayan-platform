import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Tx } from '../core/rls';

// SQL helpers for the conversations / contacts specs (docs/77 §4, migrations 20261222000100-130).

const MIGRATIONS = join(import.meta.dirname, '../../../packages/db/supabase/migrations');

/** The backfill migration's text, run again inside a rolled-back spec. */
export const BACKFILL = readFileSync(join(MIGRATIONS, '20261222000120_crm_backfill.sql'), 'utf8');

export interface ContactRow {
  display_name: string | null;
  guardian: boolean;
  teacher: boolean;
  lead: boolean;
  phones: string[];
}

/** The contact behind a phone's WhatsApp identity, with its links and every phone it holds. */
export async function contactOf(tx: Tx, phone: string): Promise<ContactRow | undefined> {
  const [c] = await tx<ContactRow[]>`select c.display_name,
      c.guardian_id is not null as guardian, c.teacher_id is not null as teacher,
      c.lead_id is not null as lead,
      array(select o.external_id from public.contact_identities o
        where o.contact_id = c.id order by o.external_id) as phones
    from public.contact_identities i join public.contacts c on c.id = i.contact_id
    where i.channel = 'whatsapp' and i.external_id = ${phone}`;
  return c;
}

/** Distinct conversations of a phone's messages, and whether every one of them has one. */
export async function conversationsOf(
  tx: Tx,
  phone: string,
): Promise<{ conversations: number; filled: boolean }> {
  const [r] = await tx<{ conversations: number; filled: boolean }[]>`select
      count(distinct conversation_id)::int as conversations,
      coalesce(bool_and(conversation_id is not null), false) as filled
    from public.messages where phone_e164 = ${phone}`;
  return r ?? { conversations: 0, filled: false };
}

export interface Parity {
  summary_gaps: number;
  message_gaps: number;
  wrong_conversation_gaps: number;
  identity_gaps: number;
}

export async function parity(tx: Tx): Promise<Parity> {
  const [p] = await tx<Parity[]>`select summary_gaps::int, message_gaps::int,
      wrong_conversation_gaps::int, identity_gaps::int
    from public.crm_conversation_parity()`;
  if (!p) throw new Error('no parity row');
  return p;
}

export const NO_GAPS: Parity = {
  summary_gaps: 0,
  message_gaps: 0,
  wrong_conversation_gaps: 0,
  identity_gaps: 0,
};

/** A guardian with a main and a second number (guardian_phones, migration 973). */
export async function familyWithTwoNumbers(
  tx: Tx,
  input: { name: string; main: string; second: string },
): Promise<string> {
  const [g] = await tx<{ id: string }[]>`insert into public.guardians (name, phone_e164, tz)
    values (${input.name}, ${input.main}, 'Asia/Riyadh') returning id`;
  if (!g) throw new Error('guardian not written');
  await tx`insert into public.guardian_phones (phone_e164, guardian_id)
    values (${input.second}, ${g.id})`;
  return g.id;
}

export async function staffUser(tx: Tx, input: { tag: string; role: string }): Promise<string> {
  const [u] = await tx<{ id: string }[]>`insert into auth.users (id, email)
    values (gen_random_uuid(), ${`${input.tag}@e2e.local`}) returning id`;
  if (!u) throw new Error('auth user not written');
  await tx`insert into public.profiles (id, role, full_name)
    values (${u.id}, ${input.role}::public.user_role, ${input.tag})`;
  return u.id;
}
