import type { Tx } from '../core/rls';
import type { Asked, Claim, Item, Result } from './work-items.types';

// The work queue in Postgres (migration work_items) as its functions see it: probe kinds the API
// knows nothing about, so no worker ever takes a row of these specs.

export const PROBE = 'probe.first';
export const SECOND = 'probe.second';
export const HOLD_MS = 60_000;

/** The new item's id, or null for a known key. */
export async function ask(tx: Tx, { subject, key, kind = PROBE, dueAt }: Asked) {
  const options = tx.json(dueAt === undefined ? {} : { due_at: dueAt });
  const [row] = await tx<{ id: string | null }[]>`
    select public.enqueue_work(${kind}, ${subject}, ${key}, ${tx.json({ n: 1 })}, ${options}) as id`;
  return row?.id ?? null;
}

const ONE: Required<Claim> = { kinds: [PROBE], atOnce: 1, take: 1, holdMs: HOLD_MS, id: null };

export function claim(tx: Tx, asked: Claim = {}) {
  const { kinds, atOnce, take, holdMs, id } = { ...ONE, ...asked };
  const p = { lane: 'e2e', kinds, at_once: atOnce, take, hold_ms: holdMs, id };
  return tx<Item[]>`select * from public.claim_work(${tx.json(p)})`;
}

/** One new item, claimed once. */
export async function held(tx: Tx, subject = 'a'): Promise<Item> {
  await ask(tx, { subject, key: `${subject}:1` });
  const [item] = await claim(tx, { atOnce: 9 });
  if (!item) throw new Error('nothing claimed');
  return item;
}

/** false when `item` is no longer held with this token. */
export async function finish(tx: Tx, item: Pick<Item, 'id' | 'token'>, result: Result) {
  const [row] = await tx<{ ok: boolean }[]>`
    select public.finish_work(${item.id}, ${item.token}::uuid, ${tx.json(result)}) as ok`;
  return row?.ok ?? null;
}

export async function itemOf(tx: Tx, key: string, kind = PROBE): Promise<Item> {
  const [row] = await tx<Item[]>`
    select * from public.work_items where kind = ${kind} and key = ${key}`;
  if (!row) throw new Error(`no work item ${kind} ${key}`);
  return row;
}

/** What may be handed on now, in the order it is offered. */
export async function offered(tx: Tx, kinds = [PROBE], limit = 10): Promise<string[]> {
  const rows = await tx<{ key: string }[]>`
    select w.key from public.due_work(${kinds}, ${limit}) with ordinality as d(id, kind, tries, place)
    join public.work_items w on w.id = d.id order by d.place`;
  return rows.map((r) => r.key);
}

/** An item that was asked for earlier and committed later: open, though a newer one is there. */
export const committedLate = (tx: Tx, key: string) =>
  tx`update public.work_items set state = 'open', code = null, ended_at = null
     where kind = ${PROBE} and key = ${key}`;

/** The hold of a process that died has ended. */
export const endHold = (tx: Tx, id: string) =>
  tx`update public.work_items set due_at = now() - interval '1 second' where id = ${id}`;

export const failedEvents = (tx: Tx, subject: string) =>
  tx<{ payload: { item_id: number; kind: string; subject: string } }[]>`
    select payload from public.domain_events
    where kind = 'work_item.failed' and payload ->> 'subject' = ${subject}`;
