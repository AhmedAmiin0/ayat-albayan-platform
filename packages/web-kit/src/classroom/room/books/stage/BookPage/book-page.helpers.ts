import type { PageBox, PagePoint } from '@ab/client-core/books';
import type { PointerEvent } from 'react';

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
