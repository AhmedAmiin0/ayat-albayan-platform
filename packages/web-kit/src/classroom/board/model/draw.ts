import type { PenColor, Stroke } from './model';

/** The slice of CanvasRenderingContext2D the board uses (a stub in tests). */
export type CtxLike = Pick<
  CanvasRenderingContext2D,
  | 'fillStyle'
  | 'strokeStyle'
  | 'lineWidth'
  | 'lineCap'
  | 'lineJoin'
  | 'fillRect'
  | 'beginPath'
  | 'moveTo'
  | 'lineTo'
  | 'stroke'
>;

export interface PaintOptions {
  width: number;
  height: number;
  /** Token name → CSS colour; `raised` is the board's paper (and the eraser's ink). */
  resolve: (token: PenColor | 'raised') => string;
}

/** The scaled points after the first, as [x, y] pairs. */
function restOf(pts: readonly number[], o: PaintOptions): [number, number][] {
  const rest: [number, number][] = [];
  for (let i = 2; i + 1 < pts.length; i += 2) {
    rest.push([(pts[i] ?? 0) * o.width, (pts[i + 1] ?? 0) * o.height]);
  }
  return rest;
}

function paintStroke(ctx: CtxLike, s: Stroke, o: PaintOptions): void {
  const [x0, y0] = s.pts;
  if (x0 === undefined || y0 === undefined) return;
  ctx.strokeStyle = o.resolve(s.erase ? 'raised' : s.color);
  ctx.lineWidth = Math.max(1, s.width * o.width);
  ctx.beginPath();
  ctx.moveTo(x0 * o.width, y0 * o.height);
  // A lone point (a tap) still leaves a dot: round caps on a zero-length line.
  const tap: [number, number][] = [[x0 * o.width + 0.01, y0 * o.height]];
  const path = s.pts.length === 2 ? tap : restOf(s.pts, o);
  path.forEach(([x, y]) => ctx.lineTo(x, y));
  ctx.stroke();
}

/**
 * Repaints the whole board: opaque paper first (the shared-board video must not be transparent),
 * then every stroke in order. The eraser paints with the paper colour, so it works in the video
 * too.
 */
export function paintBoard(ctx: CtxLike, strokes: readonly Stroke[], o: PaintOptions): void {
  ctx.fillStyle = o.resolve('raised');
  ctx.fillRect(0, 0, o.width, o.height);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const s of strokes) paintStroke(ctx, s, o);
}

/** Reads a theme token off :root (`--ink` → "#14261e"); a safe fallback when unset (tests). */
export function tokenColor(token: PenColor | 'raised'): string {
  const fallback = token === 'raised' ? '#ffffff' : '#000000';
  if (typeof document === 'undefined') return fallback;
  const value = getComputedStyle(document.documentElement).getPropertyValue(`--${token}`).trim();
  return value || fallback;
}
