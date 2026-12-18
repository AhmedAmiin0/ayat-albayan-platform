import { addCalendarDays, MINUTE_MS, wallToUtc, weekdayOfDate } from '@ab/time';
import type { Conflict, ConflictKind } from '@ab/schedule';
import type { WeeklyBusyDate, WeeklyDay } from '@ab/shared';
import type { KindsByStart, WeekSlot, WeekStart, WeekStartsInput } from './weekly-grid.types';

// Pure: the lesson-days picker's grid (docs/75), each weekday's times with their busy dates.

const DAY_MINUTES = 1440;
const WEEKDAYS = [0, 1, 2, 3, 4, 5, 6];
const two = (n: number): string => String(n).padStart(2, '0');
const hhmm = (minute: number): string => `${two(Math.floor(minute / 60))}:${two(minute % 60)}`;
const steps = (count: number, step: number): number[] =>
  Array.from({ length: count }, (_, i) => i * step);

/**
 * Every step from midnight of every day in [from, from + weeks × 7) on the wall clock of `tz`.
 * Each start is dated by wallToUtc, so a DST week keeps its wall times; passed starts are dropped.
 */
export function weekStarts(input: WeekStartsInput): WeekStart[] {
  const { from, tz, stepMin, durationMin, now } = input;
  const minutes = steps(Math.ceil(DAY_MINUTES / stepMin), stepMin);
  const dayOf = (date: string) =>
    minutes.map((minute) => {
      const starts_at = wallToUtc(date, minute, tz);
      const ends_at = new Date(starts_at.getTime() + durationMin * MINUTE_MS);
      return { date, weekday: weekdayOfDate(date), time: hhmm(minute), starts_at, ends_at };
    });
  const dates = steps(input.weeks * 7, 1).map((offset) => addCalendarDays(from, offset));
  return dates.flatMap(dayOf).filter((s) => s.starts_at > now);
}

function kindsByStart(conflicts: readonly Conflict[]): KindsByStart {
  const kinds = new Map<string, Set<ConflictKind>>();
  for (const c of conflicts) {
    kinds.set(c.startsAt, (kinds.get(c.startsAt) ?? new Set<ConflictKind>()).add(c.kind));
  }
  return kinds;
}

const busyOf = (start: WeekStart, kinds: KindsByStart): WeeklyBusyDate[] => {
  const found = kinds.get(start.starts_at.toISOString());
  return found ? [{ date: start.date, kinds: [...found] }] : [];
};

function slotsOf(starts: readonly WeekStart[], kinds: KindsByStart): WeekSlot[] {
  const slots = new Map<string, WeekSlot>();
  for (const s of starts) {
    const key = `${s.weekday} ${s.time}`;
    const slot = slots.get(key) ?? { weekday: s.weekday, time: s.time, starts: 0, busy: [] };
    slot.starts += 1;
    slot.busy.push(...busyOf(s, kinds));
    slots.set(key, slot);
  }
  return [...slots.values()];
}

const withinHours = (busy: WeeklyBusyDate): boolean => !busy.kinds.includes('outside_availability');

/** Offered while one of its weeks is inside the teacher's hours (every week when always open). */
const inside = (slot: WeekSlot): boolean =>
  slot.busy.length < slot.starts || slot.busy.some(withinHours);

/**
 * Each weekday 0–6 with its offered times in clock order; a time's `busy` lists every date that
 * clashes with what (findConflicts' kinds), [] = free every week.
 */
export function weeklyDays(
  starts: readonly WeekStart[],
  conflicts: readonly Conflict[],
): WeeklyDay[] {
  const offered = slotsOf(starts, kindsByStart(conflicts)).filter(inside);
  return WEEKDAYS.map((weekday) => ({
    weekday,
    times: offered
      .filter((s) => s.weekday === weekday)
      .toSorted((a, b) => a.time.localeCompare(b.time))
      .map(({ time, busy }) => ({ time, busy })),
  }));
}
