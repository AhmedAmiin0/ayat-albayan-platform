import type { SchedulePeriod } from '@ab/schedule';
import { dateText, weekdayOf } from '@ab/time';
import { dayMonthLabel, locale, t } from '@ab/web-kit';

/** The period switch's label (schedule.periodLabel). */
export const PERIOD_OPTIONS: { value: SchedulePeriod; label: string }[] = [
  { value: 'day', label: t.schedule.viewDay },
  { value: 'week', label: t.schedule.viewWeek },
  { value: 'month', label: t.schedule.viewMonth },
];

/** Previous, back to the period holding today, next. */
export const NAV_WORDS: Readonly<
  Record<SchedulePeriod, { prev: string; today: string; next: string }>
> = {
  day: { prev: t.schedule.prevDay, today: t.schedule.today, next: t.schedule.nextDay },
  week: { prev: t.schedule.prevWeek, today: t.schedule.thisWeek, next: t.schedule.nextWeek },
  month: {
    prev: t.teacherSchedule.prevMonth,
    today: t.teacherSchedule.thisMonth,
    next: t.teacherSchedule.nextMonth,
  },
};

const weekday: Record<string, string> = t.enums.weekday;
const midMonth = (date: string) => new Date(`${date.slice(0, 7)}-15T12:00:00Z`);

const TITLES: Readonly<Record<SchedulePeriod, (date: string) => string>> = {
  day: (date) => `${weekday[String(weekdayOf(date))] ?? ''} ${dayMonthLabel(date)}`,
  week: (date) => t.schedule.weekOf.replace('{date}', dayMonthLabel(date)),
  month: (date) =>
    dateText(midMonth(date), { tz: 'UTC', locale }, { month: 'long', year: 'numeric' }),
};

/** The shown period in words; a week reads from its Saturday (`date`). */
export const periodTitle = (period: SchedulePeriod, date: string): string => TITLES[period](date);
