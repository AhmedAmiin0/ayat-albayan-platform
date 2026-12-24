import { localizedName } from '@ab/core';
import type { SchedulePeriod } from '@ab/schedule';
import { locale, t } from '@ab/mobile-kit';
import { riyadhToday, viewerToday } from '@/calendar';

const DATE = /^\d{4}-\d{2}-\d{2}$/;

/** A route's date only when it is a calendar day; else the screen opens on today. */
export const routeDate = (date: string | undefined): string | undefined =>
  date !== undefined && DATE.test(date) ? date : undefined;

/** The day pages by Riyadh days (docs/34 §4); the week and the month by the viewer's days. */
export const salesToday = (period: SchedulePeriod, o: { now: Date; tz: string }): string =>
  period === 'day' ? riyadhToday(o.now) : viewerToday(o.now, o.tz);

/** The day's read (polled) or the week's and month's range read. */
export const salesRead = <D, R>(period: SchedulePeriod, reads: { day: D; range: R }): D | R =>
  period === 'day' ? reads.day : reads.range;

interface Teacher {
  id: string;
  name: string;
  name_en?: string | null;
}

/** Every teacher first, then the one she came for (never reordered on a tap), then the rest. */
export function teacherPills(list: readonly Teacher[] = [], lead = '') {
  const ordered = [...list.filter((tc) => tc.id === lead), ...list.filter((tc) => tc.id !== lead)];
  const label = (tc: Teacher) => localizedName({ ar: tc.name, en: tc.name_en }, locale);
  return [
    { value: '', label: t.schedule.allTeachers },
    ...ordered.map((tc) => ({ value: tc.id, label: label(tc) })),
  ];
}
