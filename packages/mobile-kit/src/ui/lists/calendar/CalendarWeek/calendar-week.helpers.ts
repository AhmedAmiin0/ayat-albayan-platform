import type { HourRange } from '@ab/schedule';
import { shape, space } from '../../../../theme';
import { itemScale } from '../calendar-look';

interface Place {
  from: number;
  hour: number;
}

type Percent = `${number}%`;

/** The hour axis beside the day columns, and the empty corner over it. */
export const AXIS = shape.control.default;

/** One hour of the axis: a compact row, taller with large text. */
export const hourHeight = (fontScale: number): number =>
  Math.round(shape.row.compact * itemScale(fontScale));

/** Points from the top of the first hour to a wall minute. */
export const minuteTop = (minute: number, at: Place): number =>
  ((minute - at.from * 60) / 60) * at.hour;

/** Where a block sits in its day column; a short lesson still gets a quarter hour. */
export function blockFrame(
  block: { start: number; end: number; column: number; columns: number },
  at: Place,
): { top: number; height: number; start: Percent; width: Percent } {
  const length = ((block.end - block.start) / 60) * at.hour;
  return {
    top: minuteTop(block.start, at),
    height: Math.max(length, at.hour / 4),
    start: `${(100 * block.column) / block.columns}%`,
    width: `${100 / block.columns}%`,
  };
}

/** The slop that brings a short block to the 44pt target. */
export function touchSlop(height: number): { top: number; bottom: number } {
  const pad = Math.max((shape.control.touch - height) / 2, 0);
  return { top: pad, bottom: pad };
}

/** Now's wall minute on this day, only while it lies within the hours drawn. */
export function nowMinuteOn(
  view: { now: { date: string; minute: number } | null; hours: HourRange },
  date: string,
): number | null {
  const minute = view.now?.date === date ? view.now.minute : null;
  const onGrid = minute !== null && minute >= view.hours.from * 60 && minute <= view.hours.to * 60;
  return onGrid ? minute : null;
}

/** Every whole hour the axis draws. */
export const hourMarks = ({ from, to }: HourRange): number[] =>
  Array.from({ length: Math.max(to - from, 0) }, (_, i) => from + i);

/** A day head: a 44pt button the width of its column. */
export const HEAD_FRAME = {
  flex: 1,
  minHeight: shape.control.touch,
  alignItems: 'center',
  justifyContent: 'center',
  paddingVertical: space[1],
  borderRadius: shape.radius.md,
} as const;
