import { shownStatus } from '@ab/client-core';
import { counted } from '@ab/core';
import { clockOfParts, dateText, localDateIn, type ClockCycle } from '@ab/time';
import { t, locale, type CalendarDayText, type CalendarItemText } from '@ab/mobile-kit';
import { clockIn } from '@/core/lib/clock';
import { dayLabel } from '@/calendar/lib/week';
import type { CalendarLesson, CalendarWords } from './calendar-text.types';

const noon = (date: string) => new Date(`${date}T12:00:00Z`);
const sep = () => t.common.listSeparator;

/** The first student's first name: what fits a 45pt block. */
export const firstName = (lesson: { students: readonly { name: string }[] }): string =>
  lesson.students[0]?.name.split(' ')[0] ?? '';

/** A block's and a month line's words in the viewer's zone and clock. */
export function calendarText<L extends CalendarLesson>(w: CalendarWords<L>): CalendarItemText<L> {
  const time = (l: L) => clockIn(new Date(l.starts_at), w.tz, w.cycle);
  return {
    time,
    title: firstName,
    spoken: (l) =>
      t.scheduleViews.blockLabel
        .replace('{students}', l.students.map((s) => s.name).join(sep()))
        .replace('{teacher}', w.teacher(l))
        .replace('{day}', dayLabel(localDateIn(new Date(l.starts_at), w.tz)))
        .replace('{time}', time(l))
        .replace('{status}', w.word?.(l)?.label ?? w.status.label(shownStatus(l))),
    look: (l) => w.word?.(l) ?? w.status.look(shownStatus(l)),
  };
}

const clockOfMinute = (minute: number, cycle: ClockCycle) =>
  clockOfParts(Math.floor(minute / 60), minute % 60, { cycle, locale });

/** An hour of the week's axis; the 12 hour clock drops «:00» to fit the narrow axis. */
export const hourLabel = (hour: number, cycle: ClockCycle): string =>
  cycle === '12'
    ? clockOfMinute(hour * 60, cycle).replace(':00', '')
    : clockOfMinute(hour * 60, cycle);

/** A week column's head: the narrow weekday, the day of the month, the spoken day and today. */
export function dayHead(date: string, today: string): CalendarDayText {
  const isToday = date === today;
  const field = (fields: Intl.DateTimeFormatOptions) =>
    dateText(noon(date), { tz: 'UTC', locale }, fields);
  return {
    weekday: field({ weekday: 'narrow' }),
    number: field({ day: 'numeric' }),
    spoken: isToday ? `${dayLabel(date)}${sep()}${t.schedule.today}` : dayLabel(date),
    today: isToday,
  };
}

/** The spoken name of a block of lessons at one time: how many, the day and the hours. */
export function groupSpoken(
  group: { items: readonly unknown[]; date: string; start: number; end: number },
  cycle: ClockCycle,
): string {
  return t.scheduleViews.groupListLabel
    .replace('{lessons}', counted(t.schedule.lessonCount, group.items.length))
    .replace('{day}', dayLabel(group.date))
    .replace('{from}', clockOfMinute(group.start, cycle))
    .replace('{to}', clockOfMinute(group.end, cycle));
}
