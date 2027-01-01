import { currentServerNow } from '@ab/client-core';
import { localDate } from '@ab/core';
import { riyadhToday } from '@ab/time';
import { t } from '@ab/web-kit';

/** Today in Riyadh (YYYY-MM-DD): the payment date field's default and its latest day. */
export function paidAtDay(now = currentServerNow()): string {
  // academy day (docs/34 b): payment days are Riyadh days (paidAtFor)
  return riyadhToday(now);
}

/** A cleared date field is an empty text, of which no instant can be made. */
export const dayProblem = (day: string): string | null =>
  localDate.safeParse(day).success ? null : t.common.required;
