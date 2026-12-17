import { cancelPolicyOf, DURATIONS, lessonStatusSchema, type Duration } from '@ab/catalog';
import { z } from 'zod';

// Executable specification of the ONE teacher-pay rule (migration 20261005000200): which lessons
// count (public.lesson_counts_for_pay) and what a lesson pays (public.teacher_rate_for). The ledger
// trigger, the monthly payout, the dashboard's teacher cost and the payout settlement all read it.

export interface PayRuleSettings {
  countLate: boolean;
  countNoShow: boolean;
  /** settings.payout_count_trials (default false). */
  countTrials: boolean;
}

export interface PayLesson {
  status: string;
  /** The lesson's rule package is 'trial' (schedule_rules.package). */
  isTrial: boolean;
}

/** What lets an outcome pay: always, or the payout setting that names it. */
const OUTCOME_GATES = ['paid', 'countLate', 'countNoShow'] as const;
const outcomeGateSchema = z.enum(OUTCOME_GATES);

const OUTCOME_PAID = z
  .record(lessonStatusSchema, outcomeGateSchema.nullable())
  .readonly()
  .decode({
    scheduled: null,
    confirmed: null,
    completed: 'paid',
    late: 'countLate',
    no_show: 'countNoShow',
    rescheduled: null,
    cancelled_by_teacher: null,
    cancelled_by_admin: null,
    excused: null,
  });

function outcomePaid(status: string, s: PayRuleSettings): boolean {
  const known = lessonStatusSchema.safeParse(status);
  const gate = known.success ? OUTCOME_PAID[known.data] : null;
  const open = { paid: true, countLate: s.countLate, countNoShow: s.countNoShow };
  return gate !== null && open[gate];
}

/** A cancellation pays as CANCEL_POLICY (@ab/catalog) says; an outcome as the settings say. */
const statusPaid = (status: string, s: PayRuleSettings): boolean =>
  cancelPolicyOf(status)?.paysTeacher ?? outcomePaid(status, s);

/**
 * Decided from the lesson alone, never from the student's CURRENT status: a student who churns
 * later does not shrink the teacher's history.
 */
export function lessonCountsForPay(l: PayLesson, s: PayRuleSettings): boolean {
  return statusPaid(l.status, s) && (!l.isTrial || s.countTrials);
}

export type Rates = Record<Duration, number | null>;

/**
 * 30/45/60/90 → that rate (null = the teacher has none; the admin sets it). Any other length is
 * pro-rated per minute from the nearest length the teacher has a rate for (ties → the longer one),
 * rounded to 2 decimals: 50 min with rate_45 = 70 → 77.78. null when the teacher has no rate.
 */
export function teacherRateFor(minutes: number, rates: Rates): number | null {
  const exact = DURATIONS.find((d) => d === minutes);
  if (exact !== undefined) return rates[exact];
  if (minutes <= 0) return null;
  const slots = DURATIONS.filter((d) => rates[d] !== null).sort(
    (a, b) => Math.abs(a - minutes) - Math.abs(b - minutes) || b - a,
  );
  const slot = slots[0];
  const rate = slot === undefined ? null : rates[slot];
  if (slot === undefined || rate === null) return null;
  return Math.round((rate * minutes * 100) / slot) / 100;
}
