import { rowsThatFit } from '@ab/schedule';
import { space, type } from '../../../../theme';
import { itemScale } from '../calendar-look';
import type { MonthMetrics } from './CalendarMonth.types';

const MAX_ROWS = 4;

/** The weekday row, a day's number and one line, for this text size. */
export function monthMetrics(fontScale: number): MonthMetrics {
  const scale = itemScale(fontScale);
  const line = type.lineHeight(type.size['2xs']) * scale;
  return {
    weekdays: line,
    head: type.lineHeight(type.size.sm) * scale + space[1],
    row: line + space[1] / 2,
  };
}

/** A day's height when `weeks` share `height`; never under its number and one line. */
export const cellHeight = (height: number, o: { weeks: number; size: MonthMetrics }): number =>
  Math.max((height - o.size.weekdays) / Math.max(o.weeks, 1), o.size.head + o.size.row);

/** The rows a day holds in that height, «+n» included: one to four. */
export const monthRows = (cell: number, size: MonthMetrics): number =>
  rowsThatFit({ height: cell, head: size.head, row: size.row, min: 1, max: MAX_ROWS });
