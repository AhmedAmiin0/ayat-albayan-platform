import { BOARD_SIZE } from '@ab/client-core/board';
import type { Stroke } from '@ab/shared/board';

/** The web canvas' own grid, which every phone scales to fit. */
export const BOARD_VIEW_BOX = `0 0 ${BOARD_SIZE.width} ${BOARD_SIZE.height}`;

const at = (n: number | undefined, size: number): string => ((n ?? 0) * size).toFixed(1);

const pointsOf = (pts: readonly number[]): string[] =>
  pts.flatMap((v, i) =>
    i % 2 === 0 ? [`${at(v, BOARD_SIZE.width)} ${at(pts[i + 1], BOARD_SIZE.height)}`] : [],
  );

/**
 * One stroke as an SVG path on the 1600×900 board (the web canvas' own size): a lone point
 * still leaves a dot, as round caps on a tiny line.
 */
export function strokePath(stroke: Stroke): string {
  const [first, ...rest] = pointsOf(stroke.pts);
  if (first === undefined) return '';
  return rest.length === 0 ? `M${first}l0.1 0` : `M${first}L${rest.join('L')}`;
}

/** The line width in board units, never thinner than one unit. */
export const strokeWidth = (stroke: Stroke): number => Math.max(1, stroke.width * BOARD_SIZE.width);

/** The largest 16:9 box that fits the space the stage is given. */
export function fitBoard(space: { width: number; height: number }): {
  width: number;
  height: number;
} {
  const width = Math.max(0, Math.min(space.width, (space.height * 16) / 9));
  return { width, height: (width * 9) / 16 };
}
