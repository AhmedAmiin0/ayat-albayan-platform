import { randomUUID } from 'node:crypto';
import type { Tx } from '../../core/rls';
import { resume, start } from '../../finance/course-pause';
import { stop } from '../course-stop';
import { outcome } from '../teacher-clash';
import { moment, teacherRow } from '../lesson-rows';
import { onLessons, place } from './lesson-places';
import type { PlaceAsk, SharedWorld } from './lesson-places.types';

// What the office does with the course of one of two students who share its lessons.

/** One of the two students with their package. */
type Who = 'first' | 'added';

const packageOf = (w: SharedWorld, who: Who) =>
  ({ first: w.firstPackage, added: w.addedPackage })[who];

export const stopCourse = (tx: Tx, w: SharedWorld, who: Who) =>
  stop(tx, { student: w[who], sub: packageOf(w, who), actor: w.actor });

export const cancelUnused = (tx: Tx, w: SharedWorld, who: Who) =>
  tx`select public.cancel_unused_package(${tx.json({
    ...{ subscription_id: packageOf(w, who), student_id: w[who] },
    ...{ actor: w.actor, reason: 'خطأ' },
  })})`;

export async function pauseCourse(tx: Tx, w: SharedWorld, who: Who): Promise<string> {
  const [row] = await tx<{ on: string }[]>`select
    (now() at time zone 'Asia/Riyadh')::date::text as on`;
  const p = { student_id: w[who], from_date: row?.on, until_date: null, actor: w.actor };
  return String((await start(tx, p)).id);
}

export const resumeCourse = (tx: Tx, w: SharedWorld, pause: string) =>
  resume(tx, { pause_id: pause, actor: w.actor });

export const leave = (ask: PlaceAsk = {}): PlaceAsk => ({ ...ask, action: 'remove' });
export const leaveRest = (ask: PlaceAsk = {}): PlaceAsk => leave({ scope: 'remaining', ...ask });

/** Cancels one lesson of the course, as the lesson's own cancel does. */
export async function cancelLesson(tx: Tx, w: SharedWorld, lesson: string): Promise<void> {
  const change = { id: lesson, from_status: 'scheduled', to_status: 'cancelled_by_admin' };
  const p = { actor: w.actor, changes: [{ ...change, chargeable: false }] };
  await tx`select public.apply_lesson_changes(${tx.json(p)})`;
}

interface Rest {
  lessons: readonly string[];
  take: 'move' | 'cancel';
}

/** «This lesson and all after it», moved or cancelled from a lesson, as the api writes it. */
export async function takeRest(tx: Tx, w: SharedWorld, rest: Rest): Promise<string> {
  const to = { move: 'rescheduled', cancel: 'cancelled_by_admin' }[rest.take];
  const changes = rest.lessons.map((id) => ({
    ...{ id, from_status: 'scheduled', to_status: to, chargeable: false },
  }));
  const ends = (await moment(tx, '6 days')).slice(0, 10);
  const p = {
    ...{ actor: w.actor, changes },
    end_rule: { id: w.rule, ends_on: ends, take: rest.take },
  };
  return outcome(tx, (sp) => sp`select public.apply_lesson_changes(${sp.json(p)})`);
}

/** The rows are older than what this transaction writes next, as they are in life. */
export async function longAgo(tx: Tx, w: SharedWorld): Promise<void> {
  await tx`update public.lessons set created_at = now() - interval '2 days' where rule_id = ${w.rule}`;
  await tx`update public.schedule_rule_students set created_at = now() - interval '2 days'
    where rule_id = ${w.rule}`;
}

/** The statuses of the three lessons, in their order. */
export async function statusesOf(tx: Tx, w: SharedWorld): Promise<string[]> {
  const rows = await tx<{ status: string }[]>`select status::text from public.lessons
    where id in ${tx([...w.lessons])} order by starts_at`;
  return rows.map((r) => r.status);
}

/** The added student on all the remaining ones; the first is taken off the first lesson. */
export async function guestAlone(tx: Tx, w: SharedWorld): Promise<void> {
  await place(tx, w, { scope: 'remaining' });
  await place(tx, w, leave({ student: w.first }));
  const [on] = await onLessons(tx, [w.lessons[0]]);
  if (on?.join() !== w.added) throw new Error('the added student is not alone');
}

/** An own weekly course of the student on the package, by create_booking; its rule. */
export async function bookOwn(tx: Tx, w: SharedWorld, who: Who): Promise<string> {
  const starts = new Date(Date.parse(await moment(tx, '9 days 3 hours')));
  const ends = new Date(starts.getTime() + 45 * 60_000);
  const at = { starts_at: starts.toISOString(), ends_at: ends.toISOString() };
  const booking = {
    rule: {
      ...{ teacher_id: await teacherRow(tx), duration_min: 45, start_time_local: '05:00' },
      tz: 'Asia/Riyadh',
      ...{ byday: [starts.getUTCDay()], starts_on: at.starts_at.slice(0, 10), ends_on: null },
      ...{ meeting_link: null, package: '8', client_request_id: randomUUID() },
      subscription_id: packageOf(w, who),
    },
    ...{ student_ids: [w[who]], lead: null, new_guardian: null, new_student: null },
    lessons: [{ ...at, meeting_link: null, override_reason: null }],
    ...{ messages: [], makeup_of: null, invoice: null, audit: { after: {} } },
  };
  const [row] = await tx<{ r: { rule_id: string } }[]>`select
    public.create_booking(${tx.json(booking)}, ${w.actor}) as r`;
  return row?.r.rule_id ?? '';
}
