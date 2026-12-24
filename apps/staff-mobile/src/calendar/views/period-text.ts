import type { SchedulePeriod } from '@ab/schedule';
import { addDays, dateText, weekStart, type DateFields } from '@ab/time';
import { t, locale, type FilterPill } from '@ab/mobile-kit';

// Calendar days are formatted at UTC noon in UTC: the device's own zone never shifts them.
const text = (date: string, fields: DateFields) =>
  dateText(new Date(`${date}T12:00:00Z`), { tz: 'UTC', locale }, fields);

const SHORT_DAY: DateFields = { weekday: 'long', day: 'numeric', month: 'numeric' };
const DAY_MONTH: DateFields = { day: 'numeric', month: 'numeric' };
const MONTH: DateFields = { month: 'long', year: 'numeric' };

/** Intl puts a comma after the weekday; the app writes a space. */
const dayText = (date: string) => text(date, SHORT_DAY).replace(/[،,]\s*/, ' ');

/** The month and year of `date`, e.g. October 2026. */
const monthTitle = (date: string): string => text(`${date.slice(0, 7)}-15`, MONTH);

const LABELS: Record<SchedulePeriod, (date: string) => string> = {
  day: dayText,
  week: (date) =>
    t.calendar.range
      .replace('{from}', text(weekStart(date), DAY_MONTH))
      .replace('{to}', text(addDays(weekStart(date), 6), DAY_MONTH)),
  month: monthTitle,
};

/** The date row's label, short enough to share a 360pt row with the period pills. */
export const periodLabel = (period: SchedulePeriod, date: string): string => LABELS[period](date);

const ARROWS: Record<SchedulePeriod, () => { prev: string; next: string }> = {
  day: () => ({ prev: t.calendar.prevDay, next: t.calendar.nextDay }),
  week: () => ({ prev: t.schedule.prevWeek, next: t.schedule.nextWeek }),
  month: () => ({ prev: t.teacherSchedule.prevMonth, next: t.teacherSchedule.nextMonth }),
};

export const periodArrows = (period: SchedulePeriod): { prev: string; next: string } =>
  ARROWS[period]();

export const periodPills = (): FilterPill<SchedulePeriod>[] => [
  { value: 'day', label: t.schedule.viewDay },
  { value: 'week', label: t.schedule.viewWeek },
  { value: 'month', label: t.schedule.viewMonth },
];
