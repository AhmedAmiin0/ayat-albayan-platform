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
import { dateAndClock, viewerZone, locale } from '@ab/web-kit';
import type { DaysProblem, DayZones } from './time-off.types';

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

const clockOf = (iso: string, tz: string): string => hhmmIn(new Date(iso), tz);
const dateOf = (iso: string, tz: string): string => localDateIn(new Date(iso), tz);
const isAt = (iso: string, written: string): boolean => Date.parse(iso) === Date.parse(written);

interface Edge {
  iso: string;
  tz: string;
}
type Days = Pick<TimeOffDraft, 'from' | 'to'>;

/**
 * The day `days` before a midnight, else the one `dayStart` writes that edge for: beside a midnight
 * the clocks skip it is 01:00, and behind UTC 23:00 of the day before.
 */
function dayOf({ iso, tz }: Edge, days: number): string | undefined {
  const date = addCalendarDays(dateOf(iso, tz), -days);
  if (clockOf(iso, tz) === '00:00') return date;
  return [date, addCalendarDays(date, 1)].find((day) => isAt(iso, dayStart(day, { days, tz })));
}

/**
 * The first and last day of an entry that is whole days in `tz`; null when it has hours. An hour
 * between two edges of one night ends a day before the one it starts.
 */
function wholeDays({ starts_at, ends_at }: Span, tz: string): Days | null {
  const from = dayOf({ iso: starts_at, tz }, 0);
  const to = dayOf({ iso: ends_at, tz }, 1);
  return from !== undefined && to !== undefined && from <= to ? { from, to } : null;
}

const onMidnights = (span: Span, tz: string): boolean =>
  [span.starts_at, span.ends_at].every((iso) => clockOf(iso, tz) === '00:00');
const onDays = (span: Span, tz: string): boolean => wholeDays(span, tz) !== null;

/**
 * The zone in which an entry is whole days, the teacher's before the reader's; null when it has
 * hours, which read in the reader's zone and are not counted in days (docs/81 §5). Without a zone
 * the leave part is off, and only midnights are the edge of a day, as before the part.
 */
export function wholeDaysZone(span: Span, { tz, readerTz }: DayZones): string | null {
  const reader = readerTz ?? viewerZone();
  const isWhole = tz === undefined && readerTz === undefined ? onMidnights : onDays;
  return [tz ?? reader, reader].find((zone) => isWhole(span, zone)) ?? null;
}

type Body = { ok: true; body: TimeOffCreate } | { ok: false; problem: DaysProblem };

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
  return { ok: false, problem: missing ? 'missing' : 'order' };
}

type Entry = Span & { reason: string | null };

/** The days an entry with hours falls on, its end by its last minute. */
const touchedDays = ({ starts_at, ends_at }: Span, tz: string): Days => ({
  from: dateOf(starts_at, tz),
  to: localDateIn(Date.parse(ends_at) - 60_000, tz),
});

/** The first and last day of an entry in `tz`. */
export const timeOffDraftOf = (off: Entry, tz: string): TimeOffDraft => ({
  ...(wholeDays(off, tz) ?? touchedDays(off, tz)),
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

const NOON = 12 * 60;
const noonOf = (date: string, tz: string): Date => wallToUtc(date, NOON, tz);

/** Whole days read as days with an exclusive end; hours read in the zone of the reader. */
export function formatTimeOff(startIso: string, endIso: string, clock: Clock & DayZones): string {
  const span = { starts_at: startIso, ends_at: endIso };
  const zone = wholeDaysZone(span, clock);
  if (zone !== null) {
    const { from, to } = wholeDays(span, zone) ?? touchedDays(span, zone);
    return dateRangeText(
      { from: noonOf(from, zone), to: noonOf(to, zone) },
      { tz: zone, locale },
      DAYS,
    );
  }
  const zoned = { ...clock, tz: clock.readerTz ?? viewerZone() };
  return `${dateAndClock(new Date(startIso), zoned, DAYS)} – ${dateAndClock(new Date(endIso), zoned, DAYS)}`;
}
