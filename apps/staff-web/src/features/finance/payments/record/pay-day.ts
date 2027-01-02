import { currentServerNow } from '@ab/client-core';
import { localDate } from '@ab/core';
import { riyadhToday } from '@ab/time';
import { t } from '@ab/web-kit';

/** Today in Riyadh (YYYY-MM-DD): the payment date field's default and its latest day. */
export function paidAtDay(now = currentServerNow()): string {
  // academy day (docs/34 b): payment days are Riyadh days (paidAtFor)
  return riyadhToday(now);
}

/** Before the academy took money: such a year is a slip of the hand, like 26 for 2026. */
const FIRST_DAY = '2020-01-01';

/** In this order: an empty field is no day at all, and only a year of five digits is no date. */
const PROBLEMS: readonly { holds: (day: string) => boolean; text: string }[] = [
  { holds: (day) => day === '', text: t.common.required },
  { holds: (day) => !localDate.safeParse(day).success, text: t.payments.dayInFuture },
  { holds: (day) => day < FIRST_DAY, text: t.payments.dayTooEarly },
  { holds: (day) => day > paidAtDay(), text: t.payments.dayInFuture },
];

/** Why money cannot be booked on this day, or null. */
export const dayProblem = (day: string): string | null =>
  PROBLEMS.find(({ holds }) => holds(day))?.text ?? null;
