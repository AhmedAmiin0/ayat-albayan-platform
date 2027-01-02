import type { Tx } from '../../core/rls';
import { moment } from '../lesson-rows';
import { outcome } from '../teacher-clash';
import { place, sharedWorld } from './lesson-places';
import type { SharedWorld } from './lesson-places.types';

// «This lesson and all after it», and the weekly rules without a package it is refused on.

interface Rest {
  lessons: readonly string[];
  take: 'move' | 'cancel';
}

/** «This lesson and all after it», moved or cancelled from a lesson, as the api writes it. */
export async function sendRest(tx: Tx, w: SharedWorld, rest: Rest): Promise<void> {
  const to = { move: 'rescheduled', cancel: 'cancelled_by_admin' }[rest.take];
  const changes = rest.lessons.map((id) => ({
    ...{ id, from_status: 'scheduled', to_status: to, chargeable: false },
  }));
  const ends = (await moment(tx, '6 days')).slice(0, 10);
  const p = {
    ...{ actor: w.actor, changes },
    end_rule: { id: w.rule, ends_on: ends, take: rest.take },
  };
  await tx`select public.apply_lesson_changes(${tx.json(p)})`;
}

/** 'ok', or the code it was refused with. */
export const takeRest = (tx: Tx, w: SharedWorld, rest: Rest): Promise<string> =>
  outcome(tx, (sp) => sendRest(sp, w, rest));

/** The rows are older than what this transaction writes next, as they are in life. */
export async function longAgo(tx: Tx, w: SharedWorld): Promise<void> {
  await tx`update public.lessons set created_at = now() - interval '2 days' where rule_id = ${w.rule}`;
  await tx`update public.schedule_rule_students set created_at = now() - interval '2 days'
    where rule_id = ${w.rule}`;
}

/** The first student's course, not linked to their package; `added` joins all of it. */
export async function groupWorld(tx: Tx): Promise<SharedWorld> {
  const w = await sharedWorld(tx);
  await tx`update public.schedule_rules set subscription_id = null where id = ${w.rule}`;
  await longAgo(tx, w);
  await place(tx, w, { scope: 'remaining' });
  return w;
}

export async function sameFamily(tx: Tx, w: SharedWorld): Promise<void> {
  await tx`update public.students set guardian_id =
    (select guardian_id from public.students where id = ${w.first}) where id = ${w.added}`;
}

/** The instant a lesson starts, in milliseconds. */
export async function startOf(tx: Tx, lesson: string): Promise<number> {
  const [row] = await tx<{ at: string }[]>`select to_jsonb(starts_at)#>>'{}' as at
    from public.lessons where id = ${lesson}`;
  return Date.parse(row?.at ?? '');
}
