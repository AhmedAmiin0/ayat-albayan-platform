import type { HourRange } from '@ab/schedule';
import type { BlockPlace } from './calendar.types';

const pct = (n: number): string => `${n}%`;
const clamp = (n: number): number => Math.min(Math.max(n, 0), 100);

/** The whole hours the axis draws, `[from, to)`. */
export const hourMarks = ({ from, to }: HourRange): number[] =>
  Array.from({ length: Math.max(to - from, 0) }, (_, i) => from + i);

/** A wall minute as a share (0 to 100) of the axis height, kept on the axis. */
export const minuteTop = (minute: number, { from, to }: HourRange): number =>
  clamp(((minute - from * 60) / Math.max((to - from) * 60, 1)) * 100);

/**
 * A block's box inside its day column: top and height by its minutes, cut to the axis; the
 * inline start and width by its column, so it mirrors in right-to-left.
 */
export function blockBox(place: BlockPlace, hours: HourRange) {
  const top = minuteTop(place.start, hours);
  const share = 100 / Math.max(place.columns, 1);
  return {
    top: pct(top),
    height: pct(minuteTop(place.end, hours) - top),
    insetInlineStart: pct(place.column * share),
    width: pct(share),
  };
}
