import { counted } from '@ab/core';
import type { PartOfDay } from '@ab/schedule';
import { calendarDayText, clockOfHhmm } from '@ab/time';
import { tzCity } from '@ab/web-kit/components/ui/form/TimeZoneSelect';
import { clockCycle } from '@ab/web-kit/lib/clock';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { locale } from '@ab/web-kit/lib/i18n/locale';

const WEEKDAY: Readonly<Record<string, string>> = t.enums.weekday;
const DAY_MONTH = { weekday: 'short', day: 'numeric', month: 'short' } as const;

export const weekdayName = (weekday: number): string => WEEKDAY[String(weekday)] ?? '';

/** A course-zone «HH:MM» as the web shows it (12 h, docs/07). */
export const timeText = (hhmm: string): string => clockOfHhmm(hhmm, clockCycle(), locale);

/** A course-zone time; its city beside it when the viewer is elsewhere (docs/07 rule 7). */
export const zonedTime = (hhmm: string, tz: string, viewerTz: string): string =>
  tz === viewerTz
    ? timeText(hhmm)
    : t.schedule.inCity.replace('{time}', timeText(hhmm)).replace('{city}', tzCity(tz) ?? tz);

export const partName = (part: PartOfDay): string => t.courseDays.partOfDay[part];

export const dateWord = (ymd: string): string => calendarDayText(ymd, locale, DAY_MONTH);

export const datesText = (dates: readonly string[]): string =>
  dates.map(dateWord).join(t.common.listSeparator);

export const timeFor = (weekday: number): string =>
  t.courseDays.timeFor.replace('{day}', weekdayName(weekday));

/** The busy weeks with their dates as text, never on hover only. */
export const busyText = (dates: readonly string[]): string =>
  `${counted(t.courseDays.status.busyOn, dates.length)}: ${datesText(dates)}`;
