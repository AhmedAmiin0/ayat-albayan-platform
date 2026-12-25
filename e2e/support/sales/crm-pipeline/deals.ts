import { randomUUID } from 'node:crypto';
import type { Tx } from '../../core/rls';

// SQL helpers for the deal specs (docs/77-crm-pipeline-plan Part B, migrations
// 20261230000130-170), called with the service role's rights (the spec's owner connection).

interface Pipeline {
  id: string;
  stages: string[];
}

/** A live pipeline with live stages in this order, written directly. */
export async function pipelineOf(tx: Tx, stages: readonly string[]): Promise<Pipeline> {
  const [p] = await tx<{ id: string }[]>`insert into public.pipelines (name, position)
    values (${`e2e-${randomUUID()}`}, 100) returning id`;
  if (!p) throw new Error('pipeline not written');
  const rows = await tx<{ id: string }[]>`insert into public.pipeline_stages
    (pipeline_id, name, position)
    select ${p.id}, s.name, s.n::int - 1 from unnest(${[...stages]}::text[])
      with ordinality s(name, n)
    returning id`;
  const ids = await tx<{ id: string }[]>`select id from public.pipeline_stages
    where pipeline_id = ${p.id} order by position`;
  if (rows.length !== stages.length) throw new Error('stages not written');
  return { id: p.id, stages: ids.map((r) => r.id) };
}

interface Outcome {
  outcome: string;
  deal_id: string | null;
  stage_id: string | null;
}

export async function createDeal(
  tx: Tx,
  input: { viewer: string; pipeline: string; stage: string; contact: string | null },
): Promise<Outcome> {
  const [r] = await tx<Outcome[]>`select outcome, deal_id, stage_id from public.crm_deal_create(
    ${input.viewer}::uuid, ${input.pipeline}::uuid, ${input.stage}::uuid,
    ${input.contact}::uuid, 'صفقة تجريبية')`;
  if (!r) throw new Error('no outcome');
  return r;
}

export async function moveDeal(
  tx: Tx,
  input: { viewer: string; deal: string; from: string; to: string },
): Promise<Outcome> {
  const [r] = await tx<Outcome[]>`select outcome, deal_id, stage_id from public.crm_deal_move(
    ${input.viewer}::uuid, ${input.deal}::uuid, ${input.from}::uuid, ${input.to}::uuid)`;
  if (!r) throw new Error('no outcome');
  return r;
}

/** A deal written directly, without the RPC (for a contact-less deal and the merge specs). */
export async function rawDeal(
  tx: Tx,
  input: { pipeline: string; stage: string; contact: string | null },
): Promise<string> {
  const [d] = await tx<{ id: string }[]>`insert into public.deals
    (pipeline_id, stage_id, contact_id, title)
    values (${input.pipeline}, ${input.stage}, ${input.contact}, 'صفقة مباشرة') returning id`;
  if (!d) throw new Error('deal not written');
  return d.id;
}

interface DealCard {
  deal_id: string;
  stage_id: string;
  name: string | null;
  phone: string | null;
  owner_id: string | null;
  stage_count: number;
}

export async function dealCards(
  tx: Tx,
  input: { viewer: string; pipeline: string; mode?: string; stage?: string | null },
): Promise<DealCard[]> {
  return tx<DealCard[]>`select deal_id, stage_id, name, phone, owner_id, stage_count
    from public.crm_deal_cards(${input.viewer}::uuid, ${input.pipeline}::uuid,
      ${input.mode ?? 'all'}, null, ${input.stage ?? null}::uuid, null, null, 10, null)`;
}

export async function contactOfDeal(tx: Tx, deal: string): Promise<string | null> {
  const [d] = await tx<{ contact_id: string | null }[]>`select contact_id from public.deals
    where id = ${deal}`;
  return d?.contact_id ?? null;
}

export async function dealAudits(tx: Tx, deal: string): Promise<string[]> {
  const rows = await tx<{ action: string }[]>`select action from public.audit_log
    where entity = 'deals' and entity_id = ${deal} order by at`;
  return rows.map((r) => r.action);
}

/** A custom role on the admin base with exactly these keys, held by the profile. */
export async function adminWith(
  tx: Tx,
  input: { profile: string; keys: readonly string[] },
): Promise<void> {
  const [r] = await tx<{ id: string }[]>`insert into public.roles (key, name_ar, base_role)
    values (${`e2e-${randomUUID()}`}, 'دور تجريبي', 'admin') returning id`;
  if (!r) throw new Error('role not written');
  await tx`insert into public.role_permissions (role_id, permission)
    select ${r.id}, k from unnest(${[...input.keys]}::text[]) k`;
  await tx`update public.profiles set role_id = ${r.id} where id = ${input.profile}`;
}
