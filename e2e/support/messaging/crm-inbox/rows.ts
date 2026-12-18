import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Tx } from '../../core/rls';

// SQL helpers for the inbox specs (docs/77-crm-inbox-plan Task 2, migrations 20261224000100-130).

const MIGRATIONS = join(import.meta.dirname, '../../../../packages/db/supabase/migrations');

/** The seed migration's text, run again inside a rolled-back spec. */
export const SEED = readFileSync(join(MIGRATIONS, '20261224000120_inbox_seed.sql'), 'utf8');

interface ConversationRow {
  id: string;
  status: 'open' | 'pending' | 'snoozed' | 'closed';
  assignee_id: string | null;
  assigned_at: string | null;
  snoozed_until: string | null;
  closed_at: string | null;
}

/** The phone's WhatsApp conversation (made by the message trigger). */
export async function conversationOf(tx: Tx, phone: string): Promise<ConversationRow> {
  const [c] = await tx<ConversationRow[]>`select id, status, assignee_id, assigned_at::text,
      snoozed_until::text, closed_at::text
    from public.conversations where channel = 'whatsapp' and external_id = ${phone}`;
  if (!c) throw new Error(`no conversation for ${phone}`);
  return c;
}

/**
 * One message; `ago` in minutes before the transaction's now() (rows of one tx share now()).
 * `by` is the staff profile that sent it (created_by); without it an outbound is automated.
 */
export async function message(
  tx: Tx,
  input: { phone: string; direction: 'inbound' | 'outbound'; ago?: number; by?: string },
): Promise<void> {
  const ago = input.ago ?? 0;
  await tx`insert into public.messages
      (direction, phone_e164, body, line, status, created_at, created_by)
    values (${input.direction}::public.message_direction, ${input.phone}, 'x', 'chat',
      ${input.direction === 'inbound' ? 'delivered' : 'sent'}::public.message_status,
      now() - make_interval(mins => ${ago}), ${input.by ?? null})`;
}

/** An inbound reaction row: a marker, not a message. */
export async function reaction(tx: Tx, phone: string): Promise<void> {
  await tx`insert into public.messages (direction, status, phone_e164, interactive_payload)
    values ('inbound', 'delivered', ${phone},
      ${tx.json({ type: 'reaction', reaction: { message_id: 'wamid.x', emoji: '👍' } })})`;
}

/** Puts the phones' chats back to the phase 1 defaults (open, no close, snooze or assignee). */
export async function toDefaults(tx: Tx, phones: readonly string[]): Promise<void> {
  await tx`update public.conversations set status = 'open', closed_at = null,
    snoozed_until = null, assignee_id = null, assigned_at = null
    where channel = 'whatsapp' and external_id = any (${[...phones]}::text[])`;
}

/** A custom role on a base role with exactly these keys, held by the profile. */
export async function holdKeys(
  tx: Tx,
  input: { profile: string; base: 'sales' | 'teacher'; keys: readonly string[] },
): Promise<void> {
  const key = `e2e-${randomUUID()}`;
  const [r] = await tx<{ id: string }[]>`insert into public.roles (key, name_ar, base_role)
    values (${key}, 'دور تجريبي', ${input.base}::public.user_role) returning id`;
  if (!r) throw new Error('role not written');
  await tx`insert into public.role_permissions (role_id, permission)
    select ${r.id}, k from unnest(${[...input.keys]}::text[]) k`;
  await tx`update public.profiles set role_id = ${r.id} where id = ${input.profile}`;
}
