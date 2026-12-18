import type { PageBox, PagePoint } from '@ab/client-core/books';
import type { PointerEvent } from 'react';
import { z } from 'zod';

/** A ring's radius and stroke as shares of the image width, so they scale with the page. */
export const RING_RADIUS = 0.025;
export const RING_STROKE = 0.005;
export const POINTER_RADIUS = 0.012;

/** A tap on the drawn page: where, in CSS pixels from its top-left corner, and the page's size. */
export function tapOf(e: PointerEvent<SVGSVGElement>): { px: PagePoint; box: PageBox } {
  const rect = e.currentTarget.getBoundingClientRect();
  return {
    px: { x: e.clientX - rect.left, y: e.clientY - rect.top },
    box: { w: rect.width, h: rect.height },
  };
}

// The keyboard way to place a ring: the arrows move a cursor in page units (Shift for a long
// step) and Enter or Space places at it. Arrows are physical, as x runs left to right on the page.
export const CURSOR_START: PagePoint = { x: 0.5, y: 0.5 };
const STEP = 0.05;
const LONG_STEP = 0.2;

const arrowKey = z.enum(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown']);
const ARROW_MOVE = z
  .record(arrowKey, z.object({ dx: z.number(), dy: z.number() }))
  .readonly()
  .decode({
    ArrowLeft: { dx: -1, dy: 0 },
    ArrowRight: { dx: 1, dy: 0 },
    ArrowUp: { dx: 0, dy: -1 },
    ArrowDown: { dx: 0, dy: 1 },
  });

const PLACE_KEYS: ReadonlySet<string> = new Set(['Enter', ' ']);
const onPage = (n: number): number => Math.min(1, Math.max(0, n));

interface KeyPress {
  key: string;
  shiftKey: boolean;
}

/** Where the cursor goes for a key, or null when the key is not an arrow. */
export function movedCursor(at: PagePoint, press: KeyPress): PagePoint | null {
  const arrow = arrowKey.safeParse(press.key);
  if (!arrow.success) return null;
  const step = press.shiftKey ? LONG_STEP : STEP;
  const { dx, dy } = ARROW_MOVE[arrow.data];
  return { x: onPage(at.x + dx * step), y: onPage(at.y + dy * step) };
}

interface KeyStep {
  cursor: PagePoint;
  place: boolean;
}

/** A key on the page: move the cursor, place at it, or nothing (null) for any other key. */
export function keyStep(at: PagePoint, press: KeyPress): KeyStep | null {
  if (PLACE_KEYS.has(press.key)) return { cursor: at, place: true };
  const moved = movedCursor(at, press);
  return moved === null ? null : { cursor: moved, place: false };
}
