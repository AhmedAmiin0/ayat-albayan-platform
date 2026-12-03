import { lessonWhenAt } from '@ab/shared';
import { durationText, payoutLockOf } from '@ab/schedule';
import { monthLabel } from '@/features/finance/payouts';
import { weekdayOf } from '@ab/time';
import { ApiError, dayMonthLabel, t } from '@ab/web-kit';
import type { Clock } from '@ab/web-kit';

// Time-edit wording (R-SCH-11); pure.

const named: Record<string, string | undefined> = t.enums.duration;
const statuses: Record<string, string | undefined> = t.enums.payoutStatus;
const weekday: Record<string, string> = t.enums.weekday;

/** A migrated 40-minute lesson shows its minutes, never a bare number. */
export const lengthText = (min: number): string =>
  durationText(min, named, t.lessons.timeEdit.durationOther);

/** The viewer's cycle, language and zone (`tz`, from useViewerTz()). */
type ZonedClock = Clock & { tz: string };

/** In the viewer's time. */
export const whenWithLength = (iso: string, mins: number, clock: ZonedClock): string =>
  `${lessonWhenAt(new Date(iso), clock)} (${lengthText(mins)})`;

/** The month and status a 409 `payout_locked` names, else null. */
export const payoutLock = (error: unknown) =>
  error instanceof ApiError ? payoutLockOf(error.body) : null;

export function lockedText(lock: { month: string; status: string }): string {
  return t.lessons.timeEdit.lockedMonth
    .replace('{month}', monthLabel(lock.month))
    .replace('{status}', statuses[lock.status] ?? lock.status);
}

/** In the viewer's time, from the last edit's old start. */
export const wasText = (info: { was: { starts_at: string } }, clock: ZonedClock): string =>
  t.lessons.timeEdit.was.replace('{when}', lessonWhenAt(new Date(info.was.starts_at), clock));

/** A picked day (YYYY-MM-DD) as its weekday name and day of month. */
export const dayText = (date: string) =>
  `${weekday[String(weekdayOf(date))] ?? ''} ${dayMonthLabel(date)}`;
