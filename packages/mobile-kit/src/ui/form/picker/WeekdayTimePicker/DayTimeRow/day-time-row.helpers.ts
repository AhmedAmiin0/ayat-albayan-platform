import { counted } from '@ab/core';
import { clockOfHhmm } from '@ab/time';
import { t } from '../../../../../lib/i18n/i18n';
import { locale } from '../../../../../lib/i18n/locale';
import { pickedBusy, weekdayName } from '../week-rows';
import type { StatusChipProps } from '../../../../feedback/StatusChip';
import type { DayRow, RowContext } from '../WeekdayTimePicker.types';

export function rowTitle(row: DayRow, ctx: RowContext): string {
  const day = weekdayName(row.pick.weekday);
  const { time } = row.pick;
  if (time === null) return day;
  const clock = clockOfHhmm(time, ctx.viewer.cycle, locale);
  return t.booking.dayAt.replace('{day}', day).replace('{time}', clock);
}

export const sheetTitle = (row: DayRow): string =>
  t.courseDays.timeFor.replace('{day}', weekdayName(row.pick.weekday));

export const rowHint = (row: DayRow): string =>
  t.courseDays.pickFor.replace('{day}', weekdayName(row.pick.weekday));

/** Sales cannot keep a time busy in some week; the admin can, the clash checked at review. */
const busyLook = (blockBusy: boolean, label: string): StatusChipProps =>
  blockBusy ? { tone: 'bad', glyph: 'struck', label } : { tone: 'act', glyph: 'half', label };

const onGrid = (row: DayRow, time: string): boolean => row.times.some((one) => one.time === time);

/**
 * Glyph, word and tone of a day's time: none yet, free every week, or busy in N weeks. A time
 * off the read's grid (a course's old time) is left to the review's check.
 */
export function rowStatus(row: DayRow, ctx: RowContext): StatusChipProps {
  const { time } = row.pick;
  if (time === null) return { tone: 'act', glyph: 'hollow', label: t.courseDays.status.none };
  if (ctx.loading) return { tone: 'neutral', glyph: 'hollow', label: t.common.loading };
  if (!onGrid(row, time)) return { tone: 'act', glyph: 'half', label: t.lessonTimes.unchecked };
  const busy = pickedBusy(row, ctx.span).length;
  if (busy === 0) return { tone: 'ok', glyph: 'fill', label: t.courseDays.status.free };
  return busyLook(ctx.blockBusy, counted(t.courseDays.status.busyOn, busy));
}
