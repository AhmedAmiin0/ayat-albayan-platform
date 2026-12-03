import { addDays, weekdayOf, weekStart } from '@ab/time';
import { dayMonthLabel, t } from '@ab/web-kit';
import type { ViewNav } from './ScheduleNav.types';
import type { ScheduleView as View } from '@ab/client-core';

export const VIEWS: { value: View; label: string }[] = [
  { value: 'day', label: t.schedule.viewDay },
  { value: 'week', label: t.schedule.viewWeek },
];

const weekday: Record<string, string> = t.enums.weekday;

/** Today's day / this week are the defaults, so they stay out of the URL. */
const orDefault = (value: string, fallback: string) => (value === fallback ? undefined : value);

const DAY: ViewNav = {
  atToday: (d) => d.day === d.today,
  label: (d) => `${weekday[String(weekdayOf(d.day))] ?? ''} ${dayMonthLabel(d.day)}`,
  step: (d, n) => ({ day: orDefault(addDays(d.day, n), d.today) }),
  open: (d) => ({ view: 'day', day: orDefault(d.week, d.thisWeek), week: undefined }),
  prev: t.schedule.prevDay,
  now: t.schedule.today,
  next: t.schedule.nextDay,
};

const WEEK: ViewNav = {
  atToday: (d) => d.week === d.thisWeek,
  label: (d) => t.schedule.weekOf.replace('{date}', dayMonthLabel(d.week)),
  step: (d, n) => ({ week: orDefault(addDays(d.week, 7 * n), d.thisWeek) }),
  open: (d) => ({ view: undefined, day: undefined, week: orDefault(weekStart(d.day), d.thisWeek) }),
  prev: t.schedule.prevWeek,
  now: t.schedule.thisWeek,
  next: t.schedule.nextWeek,
};

/** Day to week opens that week; week to day opens today or the week's Saturday. */
export const NAV_BY_VIEW: Readonly<Record<View, ViewNav>> = { day: DAY, week: WEEK };
