import { counted } from '@ab/core';
import {
  openPart,
  PART_OF_DAY,
  PARTS_OF_DAY,
  weekTimes,
  type PartOfDay,
  type WeekTime,
} from '@ab/schedule';
import {
  addCalendarDays,
  calendarDayText,
  calendarDaysBetween,
  clockOfHhmm,
  minutesOfHhmm,
  weekdayOfDate,
} from '@ab/time';
import { t } from '../../../../../../lib/i18n/i18n';
import { locale } from '../../../../../../lib/i18n/locale';
import type { FilterPill } from '../../../../PillButton';
import type { ChipView, DayRow, RowContext } from '../../WeekdayTimePicker.types';

const PICKED = '✓ ';
const BUSY = '▲ ';
const DAY_MINUTES = 1440;
const sep = t.common.listSeparator;

/** Night runs past midnight: 22:00 first, 04:30 last (docs/75 call 3). */
function dayOrder(time: string): number {
  const minute = minutesOfHhmm(time);
  return minute < PART_OF_DAY.morning ? minute + DAY_MINUTES : minute;
}

export const weekTimesOf = (row: DayRow, ctx: RowContext): WeekTime[] =>
  weekTimes({ times: row.times, picked: row.pick.time, span: ctx.span });

/** A part with no time that day is shown but cannot be chosen. */
export const partPills = (times: readonly WeekTime[]): FilterPill<PartOfDay>[] =>
  PARTS_OF_DAY.map((part) => ({
    value: part,
    label: t.courseDays.partOfDay[part],
    disabled: !times.some((one) => one.part === part),
  }));

/** The part docs/75 call 3 opens, or the first part that has a time that day. */
export function firstPart(row: DayRow, ctx: RowContext, times: readonly WeekTime[]): PartOfDay {
  const { weekday } = row.pick;
  const part = openPart({ usual: ctx.usual, days: ctx.days, weekday, times: row.times });
  const has = (one: PartOfDay) => times.some((time) => time.part === one);
  return has(part) ? part : (PARTS_OF_DAY.find(has) ?? part);
}

export const partTimes = (times: readonly WeekTime[], part: PartOfDay): WeekTime[] =>
  times
    .filter((one) => one.part === part)
    .sort((a, b) => dayOrder(a.time) - dayOrder(b.time));

const WEEK = 7;

/** How many weeks of the course a weekday has lessons in: its dates inside the span. */
function courseWeeks(date: string, span: RowContext['span']): number {
  const ahead = (weekdayOfDate(date) - weekdayOfDate(span.from) + WEEK) % WEEK;
  const first = addCalendarDays(span.from, ahead);
  return Math.floor(calendarDaysBetween(first, span.to) / WEEK) + 1;
}

function busyWord(busyOn: readonly string[], span: RowContext['span']): string {
  const [one] = busyOn;
  const every = one !== undefined && busyOn.length >= courseWeeks(one, span);
  return every ? t.courseDays.status.busyAll : counted(t.courseDays.status.busyOn, busyOn.length);
}

function said(time: WeekTime, span: RowContext['span']): { mark: string; word: string } | null {
  if (time.status === 'picked') return { mark: PICKED, word: t.courseDays.status.picked };
  return time.busyOn.length === 0 ? null : { mark: BUSY, word: busyWord(time.busyOn, span) };
}

/** Why a busy chip is off for sales, and what the admin who takes one will be asked. */
function hintOf(busy: boolean, ctx: RowContext): string | undefined {
  if (!busy) return undefined;
  return ctx.blockBusy ? t.courseDays.status.blocked : t.courseDays.status.overrideLater;
}

export function chipOf(time: WeekTime, ctx: RowContext): ChipView {
  const label = clockOfHhmm(time.time, ctx.viewer.cycle, locale);
  const line = said(time, ctx.span);
  const checked = time.status === 'picked';
  const busy = time.busyOn.length > 0;
  const disabled = ctx.blockBusy && busy && !checked;
  return {
    time: time.time,
    label,
    sub: line && `${line.mark}${line.word}`,
    name: line ? `${label}${sep}${line.word}` : label,
    hint: hintOf(busy && !checked, ctx),
    checked,
    busy,
    disabled,
  };
}

const dayText = (date: string) =>
  calendarDayText(date, locale, { weekday: 'short', day: 'numeric', month: 'short' });

/** ▲ each busy time with its dates in words, never by colour alone; sales also hear why. */
export function busyNotes(times: readonly WeekTime[], ctx: RowContext): string[] {
  const lines = times
    .filter((one) => one.busyOn.length > 0)
    .map((one) => {
      const dates = t.courseDays.preview.clash.replace('{date}', one.busyOn.map(dayText).join(sep));
      return `${BUSY}${clockOfHhmm(one.time, ctx.viewer.cycle, locale)}: ${dates}`;
    });
  const why = ctx.blockBusy ? t.courseDays.status.blocked : t.courseDays.status.overrideLater;
  return lines.length > 0 ? [...lines, why] : lines;
}

/** Said only when the day has no chip: still loading, or the teacher has no time that day. */
export function emptyLine(ctx: RowContext, count: number): string | null {
  if (count > 0) return null;
  return ctx.loading ? t.common.loading : t.schedule.noWindows;
}
