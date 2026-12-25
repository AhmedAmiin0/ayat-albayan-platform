import { timeOffCreateSchema, type TimeOffCreate } from '@ab/schedule';
import type { TimeOff } from '@ab/shared';
import {
  addCalendarDays,
  dateRangeText,
  hhmmIn,
  localDateIn,
  wallInstant,
  wallToUtc,
} from '@ab/time';
import type { Clock } from '@ab/web-kit';
import { dateAndClock, viewerZone, t, locale } from '@ab/web-kit';

/** Whole days with the end day included, as typed. */
export type TimeOffDraft = { from: string; to: string; reason: string };
type Span = Pick<TimeOff, 'starts_at' | 'ends_at'>;
export const emptyTimeOffDraft: TimeOffDraft = { from: '', to: '', reason: '' };

/**
 * 'YYYY-MM-DD' 00:00 in `tz`, then the same wall clock `days` later, as UTC ISO. A midnight that
 * does not exist (Cairo 2026-04-24) starts at 01:00 and so does the day after it (time-off.golden).
 */
const dayStart = (date: string, at: { days: number; tz: string }) => {
  if (Number.isNaN(Date.parse(`${date}T00:00:00Z`))) return date; // blank or bad: the schema says
  const start = wallToUtc(date, 0, at.tz);
  const later = addCalendarDays(localDateIn(start, at.tz), at.days);
  return wallInstant(later, hhmmIn(start, at.tz), at.tz).toISOString();
};

type Body = { ok: true; body: TimeOffCreate } | { ok: false; error: string };

/** The end is the day after the last day (UTC ISO, rule 6, R-TCH-02). */
export function toTimeOffBody(draft: TimeOffDraft, tz = viewerZone()): Body {
  const result = timeOffCreateSchema.safeParse({
    starts_at: dayStart(draft.from, { days: 0, tz }),
    ends_at: dayStart(draft.to, { days: 1, tz }),
    reason: draft.reason.trim() || null,
  });
  if (result.success) return { ok: true, body: result.data };
  // zod 4 still runs the end>start refine when a date is missing, so "missing" wins.
  const missing = result.error.issues.some((i) => i.message !== 'end_before_start');
  return { ok: false, error: missing ? t.common.required : t.common.endBeforeStart };
}

const lastDayOf = (endIso: string): Date => new Date(Date.parse(endIso) - 60_000);

/** An entry as the form shows it: its first and last day in `tz`. */
export const timeOffDraftOf = (
  off: Span & { reason: string | null },
  tz: string,
): TimeOffDraft => ({
  from: localDateIn(new Date(off.starts_at), tz),
  to: localDateIn(lastDayOf(off.ends_at), tz),
  reason: off.reason ?? '',
});

const sameDays = (a: TimeOffDraft, b: TimeOffDraft): boolean => a.from === b.from && a.to === b.to;

/**
 * A changed day sends both edges as the whole days shown, so no hidden hour leaves a shown day
 * open. With the same days the old instants stay: some entries were made with times.
 */
export function editedTimeOffBody(off: TimeOff, draft: TimeOffDraft, tz: string): Body {
  const next = toTimeOffBody(draft, tz);
  if (!next.ok) return next;
  const kept = sameDays(draft, timeOffDraftOf(off, tz)) && {
    starts_at: new Date(off.starts_at).toISOString(),
    ends_at: new Date(off.ends_at).toISOString(),
  };
  return { ok: true, body: { ...next.body, ...kept } };
}

// Western digits (docs/07 §2): intlLocale carries `nu-latn` in both languages.
const DAYS = { weekday: 'long', day: 'numeric', month: 'long' } as const;
const atMidnight = (d: Date, tz: string) => hhmmIn(d, tz) === '00:00';

/** Whole days in `clock.tz` read as days with an exclusive end; anything else keeps its times. */
export function formatTimeOff(
  startIso: string,
  endIso: string,
  clock: Clock & { tz?: string | undefined },
): string {
  const start = new Date(startIso);
  const end = new Date(endIso);
  const tz = clock.tz ?? viewerZone();
  if (atMidnight(start, tz) && atMidnight(end, tz)) {
    return dateRangeText({ from: start, to: lastDayOf(endIso) }, { tz, locale }, DAYS);
  }
  const zoned = { ...clock, tz };
  return `${dateAndClock(start, zoned, DAYS)} – ${dateAndClock(end, zoned, DAYS)}`;
}
