import type { Duration } from '@ab/catalog';
import { earningStatus, type EarningStatus } from './earnings';
import { lessonCountsForPay, teacherRateFor } from './pay-rule';

// Executable specification of public.sync_teacher_earning (migrations 177, 20261005000200 and
// *_seat_teacher_pay): the database trigger is the only writer, this twin pins its decisions in
// unit tests (the cloud run has no database).

export interface SyncLesson {
  status: string;
  minutes: number;
  teacherId: string;
  /** The rule's package is 'trial'. */
  isTrial?: boolean;
  /** Pay written on the rule of a group, in hundredths: for the lesson, or for each child on it. */
  rulePay?: { fixedMinor?: number; headMinor?: number } | null;
  /** The children on the lesson. */
  heads?: number;
}
export interface SyncEarning {
  teacherId: string;
  minutes: number;
  rate: number;
  amount: number;
  paid_amount: number;
  status: EarningStatus;
}
export interface SyncInput {
  lesson: SyncLesson;
  earning: SyncEarning | null;
  rates: Record<Duration, number | null>;
  countLate: boolean;
  countNoShow: boolean;
  countTrials?: boolean;
}
export type SyncAction =
  | { kind: 'none' }
  | { kind: 'insert'; rate: number; amount: number }
  | { kind: 'update'; rate: number; amount: number; status: EarningStatus }
  | { kind: 'delete' }
  | { kind: 'cap'; amount: number };

function counts(i: SyncInput): boolean {
  const settings = {
    countLate: i.countLate,
    countNoShow: i.countNoShow,
    countTrials: i.countTrials ?? false,
  };
  return lessonCountsForPay(
    { status: i.lesson.status, isTrial: i.lesson.isTrial ?? false },
    settings,
  );
}

type RulePay = NonNullable<SyncLesson['rulePay']>;

const minorOf = ({ fixedMinor, headMinor }: RulePay, heads: number): number | undefined =>
  fixedMinor ?? (headMinor === undefined ? undefined : headMinor * heads);

/** What the rule itself pays for the lesson (rule_pay_for), or null when it carries no pay. */
function rulePayFor({ rulePay, heads = 0 }: SyncLesson): number | null {
  const minor = rulePay ? minorOf(rulePay, heads) : undefined;
  return minor === undefined ? null : minor / 100;
}

/**
 * The rate the earning carries: frozen while the length and teacher are unchanged, else the rule's
 * own pay, else the teacher's rate now.
 */
function rateFor(i: SyncInput): number | null {
  const { earning, lesson } = i;
  if (earning?.minutes === lesson.minutes && earning.teacherId === lesson.teacherId)
    return earning.rate;
  return rulePayFor(lesson) ?? teacherRateFor(lesson.minutes, i.rates);
}

export function planEarningSync(i: SyncInput): SyncAction {
  const rate = counts(i) ? rateFor(i) : null;
  const { earning } = i;
  if (rate !== null) {
    if (!earning) return { kind: 'insert', rate, amount: rate };
    if (earning.status === 'paid') return { kind: 'none' };
    const status = earningStatus({ amount: rate, paid_amount: earning.paid_amount });
    return { kind: 'update', rate, amount: rate, status };
  }
  if (!earning) return { kind: 'none' };
  if (earning.paid_amount === 0) return { kind: 'delete' };
  return earning.status === 'paid' ? { kind: 'none' } : { kind: 'cap', amount: earning.paid_amount };
}
