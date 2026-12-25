import { dayBounds } from '@/features/teaching/schedule/overview';
import { coversDay, touchesDay } from '@/features/teaching/schedule/track-day';
import type { AgendaAway, AgendaRow, DayEntry } from './WeekAgenda.types';

export const DAY_HEADING = 'border-b border-rule pb-1.5 font-display text-h4 font-bold';

interface EntriesAsk {
  /** A day of `tz`, the zone of the viewer. */
  day: string;
  tz: string;
  /** The leave part is on; off, the agenda lists lessons only. */
  withLeave: boolean;
}

function awayOf({ teacher }: AgendaRow, { day, tz, withLeave }: EntriesAsk): AgendaAway[] {
  if (!withLeave || teacher === null) return [];
  const bounds = dayBounds(day, tz);
  return teacher.time_off
    .filter((off) => touchesDay(off, bounds))
    .map((off) => ({ off, daysOf: coversDay(off, bounds) ? undefined : teacher }));
}

/** Who has something on that day: a lesson, or a leave. */
export const entriesOf = (rows: readonly AgendaRow[], ask: EntriesAsk): DayEntry[] =>
  rows
    .map((row) => ({ row, lessons: row.days.get(ask.day) ?? [], away: awayOf(row, ask) }))
    .filter(({ lessons, away }) => lessons.length + away.length > 0);
