import { counted } from '@ab/core';
import { clockOfParts, dateText, hourLabel } from '@ab/time';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { locale } from '@ab/web-kit/lib/i18n/locale';
import { dayMonthLabel } from '@ab/web-kit/schedule/tz';
import type { CalendarEntry, MinuteSpan } from './calendar.types';

const WEB_CYCLE = '12';
const SLOT = /\{(\w+)\}/g;
const noon = (date: string): Date => new Date(`${date}T12:00:00Z`);
const JOIN = { ar: '، ', en: ', ' } as const;

/** Parts of a spoken name joined with the UI language's comma. */
export const joinParts = (parts: readonly string[]): string => parts.join(JOIN[locale]);

/** `{name}` slots of a UI string filled; a slot with no value stays as written. */
export const fillSlots = (template: string, values: Readonly<Record<string, string>>): string =>
  template.replace(SLOT, (slot, key: string) => values[key] ?? slot);

/** An hour of the axis, e.g. 5 PM: the web reads 12-hour times only. */
export const hourText = (hour: number): string => hourLabel(hour, WEB_CYCLE, locale);

/** A wall minute of the day, e.g. 5:30 PM. */
export const minuteText = (minute: number): string =>
  clockOfParts(Math.floor(minute / 60), minute % 60, { cycle: WEB_CYCLE, locale });

export const weekdayName = (date: string): string =>
  dateText(noon(date), { tz: 'UTC', locale }, { weekday: 'long' });

/** Arabic has no short weekday between the full name and its one-letter narrow form. */
const SHORT_WEEKDAY = { ar: 'narrow', en: 'short' } as const;

/** The weekday for a head too narrow for its full name: one Arabic letter, or «Sat». */
export const weekdayShort = (date: string): string =>
  dateText(noon(date), { tz: 'UTC', locale }, { weekday: SHORT_WEEKDAY[locale] });

/** The weekday and date, e.g. Saturday 3 October. */
export const dayTitle = (date: string): string => `${weekdayName(date)} ${dayMonthLabel(date)}`;

/** The spoken name of a lesson: students, teacher, day, time and status. */
export const blockLabel = (entry: CalendarEntry, date: string): string =>
  fillSlots(t.scheduleViews.blockLabel, {
    students: entry.title,
    teacher: entry.detail,
    day: dayTitle(date),
    time: entry.time,
    status: entry.status.label,
  });

/** The spoken name of lessons drawn as one block, its count in the counted plural form. */
export const groupLabel = (g: MinuteSpan & { count: number; date: string }): string =>
  fillSlots(t.scheduleViews.groupListLabel, {
    lessons: counted(t.schedule.lessonCount, g.count),
    day: dayTitle(g.date),
    from: minuteText(g.start),
    to: minuteText(g.end),
  });

/** The title of a group's list: its time span. */
export const groupTitle = (g: MinuteSpan): string =>
  fillSlots(t.scheduleViews.atTime, { from: minuteText(g.start), to: minuteText(g.end) });

/** The spoken name of a month cell's «+n»: the lessons it does not show. */
export const moreLabel = (n: number): string => counted(t.scheduleViews.moreCounted, n);

/** The day number of a month cell. */
export const dayNumber = (date: string): string =>
  dateText(noon(date), { tz: 'UTC', locale }, { day: 'numeric' });

/** The spoken name of a day button: open the day, with its lesson count. */
export const openDayLabel = (date: string, count: number): string =>
  joinParts([
    fillSlots(t.scheduleViews.openDay, { date: dayTitle(date) }),
    fillSlots(t.scheduleViews.lessonsCount, { n: String(count) }),
  ]);
