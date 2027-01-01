import { randomUUID } from 'node:crypto';
import { countedOnSchema } from '@ab/schedule';
import type { Tx } from '../../core/rls';
import type { SeatRule, SeatRuleInput } from './seat-rows.types';

// The rule of a group course for the SQL specs. It holds nobody (schedule_rule_students stays
// empty): the children stand on its lessons.

const DAY = 86_400_000;
const EVERY_DAY = [0, 1, 2, 3, 4, 5, 6];
const dayOf = (ms: number) => new Date(ms).toISOString().slice(0, 10);

const dailyAt17 = () => ({
  time: '17:00',
  tz: 'Asia/Riyadh',
  byday: EVERY_DAY,
  startsOn: dayOf(Date.now() - 30 * DAY),
  endsOn: null,
  payFixed: null,
  payHead: null,
});

/** The children on a lesson of a group, those the api specs commit too: each stands apart from what
 * a comparison with the text of before may count. */
export const IN_A_GROUP = `select ls.student_id from public.lesson_students ls
  join public.lessons l on l.id = ls.lesson_id
  join public.schedule_rules r on r.id = l.rule_id where r.counted_on <> 'package'`;

/** An active daily rule at 17:00 from last month on, counted on a seat. */
export async function seatRule(tx: Tx, input: SeatRuleInput): Promise<SeatRule> {
  const { series = randomUUID(), ...rule } = { ...dailyAt17(), ...input };
  const [r] = await tx<{ id: string }[]>`insert into public.schedule_rules
    (teacher_id, duration_min, start_time_local, tz, byday, starts_on, ends_on, counted_on,
     series_id, series_title, pay_fixed_minor, pay_head_minor)
    values (${rule.teacher}, 45, ${rule.time}, ${rule.tz}, ${rule.byday}, ${rule.startsOn},
            ${rule.endsOn}, ${countedOnSchema.enum.seat}, ${series}, 'دورة التجويد',
            ${rule.payFixed}, ${rule.payHead})
    returning id`;
  if (!r) throw new Error('seat rule not written');
  return { id: r.id, series };
}
