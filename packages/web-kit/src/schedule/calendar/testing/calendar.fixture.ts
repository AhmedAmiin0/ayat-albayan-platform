import { weekGrid } from '@ab/client-core';
import { periodDays } from '@ab/schedule';
import { clockOf } from '@ab/time';
import { clockCycle } from '@ab/web-kit/lib/clock';
import { locale } from '@ab/web-kit/lib/i18n/locale';
import type { CalendarEntry } from '@ab/web-kit/schedule/calendar/calendar.types';

export interface FixtureLesson {
  id: string;
  starts_at: string;
  ends_at: string;
  student: string;
  teacher: string;
  status: 'confirmed' | 'cancelled';
}

export const WEEK = '2026-10-03';
const ZONE = 'Asia/Riyadh';

/** A lesson on `date` at Riyadh `hour` (UTC+3), `minutes` long. */
export function aLesson(o: { id: string; date: string; hour: number; minutes?: number }) {
  const start = Date.parse(`${o.date}T00:00:00Z`) + (o.hour - 3) * 3_600_000;
  const end = start + (o.minutes ?? 60) * 60_000;
  return {
    id: o.id,
    starts_at: new Date(start).toISOString(),
    ends_at: new Date(end).toISOString(),
    student: `Student ${o.id}`,
    teacher: 'Teacher B',
    status: 'confirmed' as const,
  } satisfies FixtureLesson;
}

const LOOK = {
  confirmed: { tone: 'ok', glyph: 'fill', label: 'مؤكدة' },
  cancelled: { tone: 'bad', glyph: 'struck', label: 'ملغاة' },
} as const;

/** The time as the screens print it: 12-hour, read in Riyadh. */
export const fixtureEntry = (l: FixtureLesson): CalendarEntry => ({
  time: clockOf(new Date(l.starts_at), { tz: ZONE, cycle: clockCycle(), locale }),
  title: l.student,
  detail: l.teacher,
  status: LOOK[l.status],
});

/** The week of WEEK in Riyadh with `lessons`, «now» at `now`. */
export const fixtureWeek = (lessons: readonly FixtureLesson[], now: string) =>
  weekGrid({
    lessons,
    dates: periodDays('week', WEEK),
    zone: ZONE,
    maxColumns: 2,
    now: new Date(now),
  });
