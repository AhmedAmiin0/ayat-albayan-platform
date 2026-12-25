import type { Tx } from '../../support/core/rls';

// Rows for the automations SQL specs (migrations 20270102000210-240), written as the owner.

export const switchAutomations = (tx: Tx, on: boolean) =>
  tx`insert into public.settings (key, value) values ('crm_automations_enabled', to_jsonb(${on}::boolean))
    on conflict (key) do update set value = excluded.value`;

/** A contact with a WhatsApp chat: the first inbound message makes the chat and its contact. */
export async function contactFor(tx: Tx, phone: string): Promise<{ id: string; chat: string }> {
  await tx`insert into public.messages (direction, phone_e164, body, created_at)
    values ('inbound', ${phone}, 'e2e hello', now() - interval '2 days')`;
  const [c] = await tx<{ id: string | null; chat: string }[]>`select contact_id as id, id as chat
    from public.conversations where channel = 'whatsapp' and external_id = ${phone}`;
  if (!c?.id) throw new Error('no contact for the chat');
  return { id: c.id, chat: c.chat };
}

export async function newTag(tx: Tx, name: string): Promise<string> {
  const [t] = await tx<{ id: string }[]>`insert into public.tags (name, color)
    values (${name}, 1) returning id`;
  if (!t) throw new Error('tag not written');
  return t.id;
}

interface Live {
  trigger: { kind: string } & Record<string, unknown>;
  steps?: readonly unknown[];
  by: string;
  families?: boolean;
}

/** An «on» automation with one published version. */
export async function liveAutomation(tx: Tx, live: Live): Promise<string> {
  const steps = live.steps ?? [{ kind: 'end', key: 'e' }];
  const draft = { name: 'e2e', trigger: live.trigger, steps };
  const [a] = await tx<{ id: string }[]>`insert into public.crm_automations
    (name, draft, include_families)
    values ('e2e', ${JSON.stringify(draft)}::jsonb, ${live.families ?? false})
    returning id`;
  if (!a) throw new Error('automation not written');
  const [v] = await tx<{ id: string }[]>`insert into public.crm_automation_versions
    (automation_id, no, trigger_kind, trigger, steps)
    values (${a.id}, 1, ${live.trigger.kind}, ${JSON.stringify(live.trigger)}::jsonb,
      ${JSON.stringify(steps)}::jsonb) returning id`;
  if (!v) throw new Error('version not written');
  await tx`update public.crm_automations set live_version = ${v.id}, state = 'on',
    on_by = ${live.by} where id = ${a.id}`;
  return a.id;
}

export const runsOf = (tx: Tx, automation: string) =>
  tx<{ id: string; contact_id: string; depth: number; state: string; end_reason: string | null }[]>`
    select id, contact_id, depth, state, end_reason from public.crm_automation_runs
    where automation_id = ${automation} order by started_at, id`;
