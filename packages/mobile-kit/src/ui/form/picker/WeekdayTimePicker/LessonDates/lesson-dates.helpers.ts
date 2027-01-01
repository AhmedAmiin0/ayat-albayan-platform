import { counted } from '@ab/core';
import type { CourseDate, DayPick } from '@ab/schedule';
import { calendarDayText, clockOfHhmm, type ClockCycle } from '@ab/time';
import { t } from '../../../../../lib/i18n/i18n';
import { locale } from '../../../../../lib/i18n/locale';
import { weekdayName } from '../week-rows';
import type { DateLine, DatesInput, LessonDatesView } from './LessonDates.types';

const CLASH = '▲ ';
const sep = t.common.listSeparator;
const dayText = (date: string) => calendarDayText(date, locale, { day: 'numeric', month: 'long' });

function heading(day: DayPick, cycle: ClockCycle): string {
  const name = weekdayName(day.weekday);
  if (day.time === null) return name;
  const clock = clockOfHhmm(day.time, cycle, locale);
  return t.booking.dayAt.replace('{day}', name).replace('{time}', clock);
}

function lineOf(day: DayPick, input: DatesInput): DateLine {
  const busy = input.busy.get(day.weekday) ?? [];
  const mine = input.dates.filter((one) => one.weekday === day.weekday).map((one) => one.date);
  const clashes = mine.filter((date) => busy.includes(date));
  const marked = (date: string) => `${busy.includes(date) ? CLASH : ''}${dayText(date)}`;
  const said = clashes.map(dayText).join(sep);
  return {
    weekday: day.weekday,
    heading: heading(day, input.cycle),
    dates: mine.map(marked).join(sep),
    clash: clashes.length === 0 ? null : t.courseDays.preview.clash.replace('{date}', said),
  };
}

function titleOf(first: CourseDate, last: CourseDate, count: number): string {
  return counted(t.courseDays.preview.count, count)
    .replace('{first}', dayText(first.date))
    .replace('{last}', dayText(last.date));
}

/** The course's N dates by weekday, each clash marked ▲ and said in words; a title alone before. */
export function lessonDatesView(input: DatesInput): LessonDatesView {
  const [first] = input.dates;
  const last = input.dates.at(-1);
  const none = first === undefined || last === undefined;
  if (none) return { title: t.courseDays.preview.empty, lines: [] };
  return {
    title: titleOf(first, last, input.dates.length),
    lines: input.days.map((day) => lineOf(day, input)),
  };
}
