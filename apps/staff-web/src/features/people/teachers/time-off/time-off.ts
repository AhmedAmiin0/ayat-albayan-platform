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
import type { DayZones } from './time-off.types';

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

const atMidnight = (iso: string, tz: string) => hhmmIn(new Date(iso), tz) === '00:00';

/**
 * The zone in which an entry is whole days, the teacher's before the reader's; null when it has
 * hours, which read in the reader's zone and are not counted in days (docs/81 §5).
 */
export function wholeDaysZone(
  { starts_at, ends_at }: Span,
  { tz, readerTz = viewerZone() }: DayZones,
): string | null {
  const isWhole = (zone: string) => atMidnight(starts_at, zone) && atMidnight(ends_at, zone);
  return [tz ?? readerTz, readerTz].find(isWhole) ?? null;
}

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

type Entry = Span & { reason: string | null };

/** The first and last day of an entry in `tz`. */
export const timeOffDraftOf = (off: Entry, tz: string): TimeOffDraft => ({
  from: localDateIn(new Date(off.starts_at), tz),
  to: localDateIn(lastDayOf(off.ends_at), tz),
  reason: off.reason ?? '',
});

/** The days the form opens on: those the entry reads as, else the teacher's days it falls in. */
export const shownDraftOf = (off: Entry, zones: DayZones): TimeOffDraft =>
  timeOffDraftOf(off, wholeDaysZone(off, zones) ?? zones.tz ?? viewerZone());

const sameDays = (a: TimeOffDraft, b: TimeOffDraft): boolean => a.from === b.from && a.to === b.to;

/**
 * A changed day sends both edges as the whole days shown, so no hidden hour leaves a shown day
 * open. With the same days the old instants stay: some entries were made with times.
 */
export function editedTimeOffBody(off: TimeOff, draft: TimeOffDraft, zones: DayZones): Body {
  const next = toTimeOffBody(draft, zones.tz);
  if (!next.ok) return next;
  const kept = sameDays(draft, shownDraftOf(off, zones)) && {
    starts_at: new Date(off.starts_at).toISOString(),
    ends_at: new Date(off.ends_at).toISOString(),
  };
  return { ok: true, body: { ...next.body, ...kept } };
}

// Western digits (docs/07 §2): intlLocale carries `nu-latn` in both languages.
const DAYS = { weekday: 'long', day: 'numeric', month: 'long' } as const;

/** Whole days read as days with an exclusive end; hours read in the zone of the reader. */
export function formatTimeOff(startIso: string, endIso: string, clock: Clock & DayZones): string {
  const start = new Date(startIso);
  const days = wholeDaysZone({ starts_at: startIso, ends_at: endIso }, clock);
  if (days !== null) {
    return dateRangeText({ from: start, to: lastDayOf(endIso) }, { tz: days, locale }, DAYS);
  }
  const zoned = { ...clock, tz: clock.readerTz ?? viewerZone() };
  return `${dateAndClock(start, zoned, DAYS)} – ${dateAndClock(new Date(endIso), zoned, DAYS)}`;
}
