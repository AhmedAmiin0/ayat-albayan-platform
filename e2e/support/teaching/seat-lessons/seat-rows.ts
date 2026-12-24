import { randomUUID } from 'node:crypto';
import type { Tx } from '../../core/rls';
import type { RuleLessonInput, SeatRule, SeatRuleInput } from './seat-rows.types';

// Rows of a group course for the SQL specs: a rule counted on a seat holds nobody
// (schedule_rule_students stays empty), its children stand on the lessons.

const MIN = 60_000;
const DAY = 86_400_000;
const EVERY_DAY = [0, 1, 2, 3, 4, 5, 6];
const dayOf = (ms: number) => new Date(ms).toISOString().slice(0, 10);

const dailyAt17 = () => ({
  time: '17:00',
  byday: EVERY_DAY,
  startsOn: dayOf(Date.now() - 30 * DAY),
  endsOn: null,
  payFixed: null,
  payHead: null,
});

/** An active daily rule at 17:00 Riyadh from last month on, counted on a seat. */
export async function seatRule(tx: Tx, input: SeatRuleInput): Promise<SeatRule> {
  const series = randomUUID();
  const rule = { ...dailyAt17(), ...input };
  const [r] = await tx<{ id: string }[]>`insert into public.schedule_rules
    (teacher_id, duration_min, start_time_local, tz, byday, starts_on, ends_on, counted_on,
     series_id, series_title, pay_fixed_minor, pay_head_minor)
    values (${rule.teacher}, 45, ${rule.time}, 'Asia/Riyadh', ${rule.byday}, ${rule.startsOn},
            ${rule.endsOn}, 'seat', ${series}, 'دورة التجويد', ${rule.payFixed}, ${rule.payHead})
    returning id`;
  if (!r) throw new Error('seat rule not written');
  return { id: r.id, series };
}

export async function lessonOn(tx: Tx, input: RuleLessonInput): Promise<string> {
  const [l] = await tx<{ id: string }[]>`insert into public.lessons
    (rule_id, teacher_id, starts_at, ends_at, status)
    values (${input.rule}, ${input.teacher}, ${new Date(input.at).toISOString()},
            ${new Date(input.at + 45 * MIN).toISOString()}, ${input.status ?? 'scheduled'})
    returning id`;
  if (!l) throw new Error('lesson not written');
  for (const child of input.children)
    await tx`insert into public.lesson_students (lesson_id, student_id) values (${l.id}, ${child})`;
  return l.id;
}

const phone = () => `+9665${String(Math.floor(Math.random() * 1e8)).padStart(8, '0')}`;

/** An active child of a new family; `teacher` is the assigned private teacher. */
export async function childOf(tx: Tx, teacher: string | null = null): Promise<string> {
  const [g] = await tx<
    { id: string }[]
  >`insert into public.guardians (name, phone_e164, country, tz)
    values ('ولي أمر الدورة', ${phone()}, 'SA', 'Asia/Riyadh') returning id`;
  const [s] = await tx<{ id: string }[]>`insert into public.students
    (guardian_id, name, name_normalized, tz, teacher_id, status)
    values (${g?.id ?? ''}, 'طالب الدورة', 'طالب الدورة', 'Asia/Riyadh', ${teacher}, 'active')
    returning id`;
  if (!s) throw new Error('child not written');
  return s.id;
}

/** A package of `total` lessons with `used` counted before the platform, from last month on. */
export async function packageOf(
  tx: Tx,
  input: { child: string; total: number; used: number },
): Promise<string> {
  const [s] = await tx<{ id: string }[]>`insert into public.subscriptions
    (student_id, duration, lessons_total, lessons_used_before, price, price_source, starts_on,
     renews_on, status)
    values (${input.child}, 45, ${input.total}, ${input.used}, 0, '{}'::jsonb,
            ${dayOf(Date.now() - 30 * DAY)}, ${dayOf(Date.now() + 30 * DAY)}, 'active') returning id`;
  if (!s) throw new Error('package not written');
  return s.id;
}
