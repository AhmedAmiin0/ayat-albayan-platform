import { dayLines, periodDays } from '@ab/schedule';
import { localDateIn } from '@ab/time';
import type { ScheduleMonthDay } from './schedule-views.types';

/**
 * The month around `date` in whole weeks, each day with its first lines and «+n». A lesson is
 * on the local day it starts.
 */
export function monthDays<L extends { starts_at: string }>(o: {
  date: string;
  today: string;
  lessons: readonly L[];
  zone: string;
  rows: number;
}): ScheduleMonthDay<L>[][] {
  const dated = o.lessons.map((lesson) => ({
    lesson,
    day: localDateIn(new Date(lesson.starts_at), o.zone),
  }));
  const on = (date: string) => dated.filter((d) => d.day === date).map((d) => d.lesson);
  const month = o.date.slice(0, 7);
  const cells = periodDays('month', o.date).map((date) => ({
    date,
    inMonth: date.slice(0, 7) === month,
    today: date === o.today,
    ...dayLines(on(date), o.rows),
  }));
  return Array.from({ length: cells.length / 7 }, (_, i) => cells.slice(i * 7, i * 7 + 7));
}
