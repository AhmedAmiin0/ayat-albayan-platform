import { counted } from '@ab/core';
import { courseDates } from '@ab/schedule';
import type { CourseDate, DayPick, TimeGroup } from '@ab/schedule';
import { WEEKLY_SLOTS_MAX_WEEKS } from '@ab/shared';
import { addCalendarDays } from '@ab/time';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { LessonDatesProps, LessonLine } from './LessonDates/LessonDates.types';
import type { CourseFrame, RowsContext } from './WeekdayTimePicker.types';
import { dayTimes } from './rows.helpers';
import { dateWord, datesText, timeText, weekdayName } from './words.helpers';

const groupOf = ({ weekday, time }: DayPick): TimeGroup[] =>
  time === null ? [] : [{ startTimeLocal: time, byday: [weekday] }];

/** The course's dates while every picked day has its time, else none. */
export function lessonDates(days: readonly DayPick[], course: CourseFrame): CourseDate[] {
  if (days.some((day) => day.time === null)) return [];
  const { startsOn, lessonsTotal, tz } = course;
  return courseDates({ groups: days.flatMap(groupOf), startsOn, lessonsTotal, tz });
}

/** Up to the last lesson, or the longest the course runs at one day a week (docs/75 §API). */
export function spanOf(course: CourseFrame, dates: readonly CourseDate[]) {
  const weeks = Math.min(Math.max(course.lessonsTotal, 1), WEEKLY_SLOTS_MAX_WEEKS);
  const longest = addCalendarDays(course.startsOn, weeks * 7 - 1);
  return { from: course.startsOn, to: dates.at(-1)?.date ?? longest };
}

const busyOn = (ctx: RowsContext) => (day: DayPick): string[] =>
  dayTimes(ctx, day).find((time) => time.time === day.time)?.busyOn ?? [];

const clashDates = (ctx: RowsContext): Set<string> => new Set(ctx.days.flatMap(busyOn(ctx)));

const lineOf = (dates: readonly CourseDate[], clashes: Set<string>) =>
  (day: DayPick): LessonLine => ({
    key: String(day.weekday),
    label: `${weekdayName(day.weekday)} ${timeText(day.time ?? '')}`,
    dates: dates
      .filter((date) => date.weekday === day.weekday)
      .map(({ date }) => ({ date, text: dateWord(date), clash: clashes.has(date) })),
  });

function titleOf(dates: readonly CourseDate[]): string {
  const first = dates[0]?.date ?? '';
  const last = dates.at(-1)?.date ?? '';
  const count = counted(t.courseDays.preview.count, dates.length);
  return count.replace('{first}', dateWord(first)).replace('{last}', dateWord(last));
}

/** The lesson list under the rows; empty until the week plan is whole. */
export function lessonsOf(ctx: RowsContext, dates: readonly CourseDate[]): LessonDatesProps {
  if (dates.length === 0) return { title: '', lines: [], clash: null };
  const clashes = clashDates(ctx);
  const hit = dates.map(({ date }) => date).filter((date) => clashes.has(date));
  return {
    title: titleOf(dates),
    lines: ctx.days.map(lineOf(dates, clashes)),
    clash: hit.length === 0 ? null : t.courseDays.preview.clash.replace('{date}', datesText(hit)),
  };
}
