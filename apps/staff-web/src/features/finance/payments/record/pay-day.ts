import { currentServerNow } from '@ab/client-core';
import { riyadhToday } from '@ab/time';

/** Today in Riyadh (YYYY-MM-DD): the payment date field's default and its latest day. */
export function paidAtDay(now = currentServerNow()): string {
  // academy day (docs/34 b): payment days are Riyadh days (paidAtFor)
  return riyadhToday(now);
}
