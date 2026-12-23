import {
  courseDates,
  weekTimes,
  type CourseDate,
  type DayPick,
  type WeekTimesInput,
} from '@ab/schedule';
import { WEEK_ORDER, type WeeklySlotsResponse } from '@ab/shared';
import { t } from '../../../../lib/i18n/i18n';
import type { CourseFrame, DayRow } from './WeekdayTimePicker.types';

// A course's dates hang on its weekdays alone, so a day with no time yet still places its lessons.
const ANY_TIME = '00:00';
type Span = WeekTimesInput['span'];
const weekdays: Readonly<Record<string, string>> = t.enums.weekday;

const shortWeekdays: Readonly<Record<string, string>> = t.enums.weekdayShort;

export const weekdayName = (weekday: number): string => weekdays[String(weekday)] ?? '';
export const weekdayShort = (weekday: number): string => shortWeekdays[String(weekday)] ?? '';

/** The toggles' weekdays as picks in week order, each kept day with its time. */
export const withWeekdays = (days: readonly DayPick[], picked: readonly number[]): DayPick[] =>
  WEEK_ORDER.filter((weekday) => picked.includes(weekday)).map(
    (weekday) => days.find((day) => day.weekday === weekday) ?? { weekday, time: null },
  );

export function lessonDates(days: readonly DayPick[], course: CourseFrame): CourseDate[] {
  const groups = days.map((day) => ({
    startTimeLocal: day.time ?? ANY_TIME,
    byday: [day.weekday],
  }));
  return courseDates({ groups, ...course });
}

export const spanOf = (dates: readonly CourseDate[], startsOn: string): Span => ({
  from: dates[0]?.date ?? startsOn,
  to: dates.at(-1)?.date ?? startsOn,
});

export const timesOf = (read: WeeklySlotsResponse | undefined, weekday: number) =>
  read?.days.find((day) => day.weekday === weekday)?.times ?? [];

/** The course dates a day's picked time clashes on; none without a time. */
export function pickedBusy(row: DayRow, span: Span): string[] {
  const picked = row.pick.time;
  const times = weekTimes({ times: row.times, picked, span });
  return times.find((one) => one.time === picked)?.busyOn ?? [];
}
