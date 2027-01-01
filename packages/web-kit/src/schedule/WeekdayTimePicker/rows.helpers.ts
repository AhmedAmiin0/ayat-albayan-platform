import { counted } from '@ab/core';
import { openPart, PARTS_OF_DAY, weekTimes } from '@ab/schedule';
import type { DayPick, PartOfDay, TimeStatus, WeekTime } from '@ab/schedule';
import type { WeeklySlotsResponse } from '@ab/shared';
import { addCalendarDays, otherZoneClock, weekdayOfDate, zonedInstant } from '@ab/time';
import type { ChipOption } from '@ab/web-kit/components/ui/form/RadioChips';
import { clockCycle } from '@ab/web-kit/lib/clock';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { locale } from '@ab/web-kit/lib/i18n/locale';
import type { DayTimeRowProps, RowStatus } from './DayTimeRow/DayTimeRow.types';
import type { RowsContext } from './WeekdayTimePicker.types';
import { busyText, partName, timeFor, timeText, weekdayName, zonedTime } from './words.helpers';

export type RowData = Omit<DayTimeRowProps, 'onOpen' | 'onPart' | 'onTime'>;

const timesOf = (read: WeeklySlotsResponse | undefined, weekday: number) =>
  read?.days.find((day) => day.weekday === weekday)?.times ?? [];

const DETAIL: Readonly<Record<TimeStatus, (time: WeekTime) => string | undefined>> = {
  picked: () => t.courseDays.status.picked,
  busy: (time) => counted(t.courseDays.status.busyOn, time.busyOn.length),
  free: () => undefined,
};

const isBusy = (time: WeekTime): boolean => time.busyOn.length > 0;

/** Sales cannot pick a time busy in any course week (docs/16 decision 3); the admin can. */
const chipOf =
  (blockBusy: boolean) =>
  (time: WeekTime): ChipOption<string> => ({
    value: time.time,
    label: timeText(time.time),
    detail: DETAIL[time.status](time),
    tone: isBusy(time) ? 'act' : undefined,
    disabled: blockBusy && time.status === 'busy',
  });

/** What the picked time means for every week of the course. */
export function rowStatus(
  picked: WeekTime | undefined,
  day: DayPick,
  blockBusy: boolean,
): RowStatus {
  if (day.time === null) return { text: t.courseDays.status.none, tone: 'act' };
  if (picked === undefined) return { text: t.lessonTimes.unchecked, tone: 'act' };
  if (!isBusy(picked)) return { text: t.courseDays.status.free, tone: 'ok' };
  return { text: busyText(picked.busyOn), tone: blockBusy ? 'bad' : 'act' };
}

const titleOf = (ctx: RowsContext, { weekday, time }: DayPick): string =>
  time === null
    ? weekdayName(weekday)
    : t.booking.dayAt
        .replace('{day}', weekdayName(weekday))
        .replace('{time}', zonedTime(time, ctx.course.tz, ctx.viewerTz));

/** The first date on or after `from` that falls on `weekday`. */
const firstOn = (from: string, weekday: number): string =>
  addCalendarDays(from, (weekday - weekdayOfDate(from) + 7) % 7);

/** The teacher's and the viewer's clocks, each only when it differs from the course's. */
function clocksOf(ctx: RowsContext, { weekday, time }: DayPick): string[] {
  if (time === null) return [];
  const { tz, startsOn } = ctx.course;
  const at = new Date(zonedInstant(firstOn(startsOn, weekday), time, tz));
  const opts = { tz, cycle: clockCycle(), locale };
  const lines: [string, string | null][] = [
    [t.lessonTimes.teacherTime, otherZoneClock(at, ctx.read?.teacher_tz, opts)],
    [t.lessonTimes.viewerTime, otherZoneClock(at, ctx.viewerTz, opts)],
  ];
  return lines.flatMap(([text, clock]) => (clock === null ? [] : [text.replace('{time}', clock)]));
}

const partOptions = (times: readonly WeekTime[]) =>
  PARTS_OF_DAY.map((part) => ({
    value: part,
    label: partName(part),
    count: times.filter((time) => time.part === part).length,
  }));

const partOf = (ctx: RowsContext, day: DayPick): PartOfDay => {
  const times = timesOf(ctx.read, day.weekday);
  const open = { usual: ctx.course.usual, days: ctx.days, weekday: day.weekday, times };
  return ctx.parts[day.weekday] ?? openPart(open);
};

/** The day's times over the course span; a picked one stays picked when busy. */
export const dayTimes = (ctx: RowsContext, day: DayPick): WeekTime[] =>
  weekTimes({ times: timesOf(ctx.read, day.weekday), picked: day.time, span: ctx.span });

export function rowData(ctx: RowsContext, day: DayPick): RowData {
  const all = dayTimes(ctx, day);
  const part = partOf(ctx, day);
  const shown = all.filter((time) => time.part === part);
  const blocked = ctx.blockBusy && shown.some((time) => time.status === 'busy');
  return {
    label: timeFor(day.weekday),
    title: titleOf(ctx, day),
    status: rowStatus(all.find((time) => time.time === day.time), day, ctx.blockBusy),
    open: ctx.open === day.weekday,
    part,
    partOptions: partOptions(all),
    name: `${ctx.name}-${day.weekday}`,
    options: shown.map(chipOf(ctx.blockBusy)),
    time: day.time,
    blockedNote: blocked ? t.courseDays.status.blocked : null,
    clocks: clocksOf(ctx, day),
  };
}
