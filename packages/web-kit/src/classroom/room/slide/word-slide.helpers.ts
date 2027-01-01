import type { MouseEvent, PointerEvent } from 'react';
import type { PressWay, Release, SlidePoint, WordSlideInput } from './word-slide.types';

/** Narrower than the shortest word, so a fast move skips none between two events. */
const STEP_PX = 6;
/** A jump across the whole screen is still a bounded number of hit tests. */
const STEPS_MAX = 60;
/** Below a browser's own scroll slop, so a slide is known before the browser takes the finger. */
const PRESS_PX = 10;

export const pointOf = (e: PointerEvent): SlidePoint => ({ x: e.clientX, y: e.clientY });

/** The points from `from` (left out) to `to` (included). */
export function pathTo(from: SlidePoint, to: SlidePoint): SlidePoint[] {
  const far = Math.hypot(to.x - from.x, to.y - from.y);
  const steps = Math.min(STEPS_MAX, Math.max(1, Math.ceil(far / STEP_PX)));
  return Array.from({ length: steps }, (_, i) => {
    const part = (i + 1) / steps;
    return { x: from.x + (to.x - from.x) * part, y: from.y + (to.y - from.y) * part };
  });
}

/** The word under a point of this page; a gap, a margin or something over the page is none. */
export function wordUnder(
  page: HTMLElement,
  at: SlidePoint,
  attribute: WordSlideInput['attribute'],
): string | null {
  const word = document.elementFromPoint(at.x, at.y)?.closest(`[${attribute}]`);
  return word && page.contains(word) ? word.getAttribute(attribute) : null;
}

export function wayOf(from: SlidePoint, to: SlidePoint): PressWay {
  const [dx, dy] = [Math.abs(to.x - from.x), Math.abs(to.y - from.y)];
  if (Math.hypot(dx, dy) <= PRESS_PX) return 'still';
  return dx > dy ? 'sideways' : 'scroll';
}

/** Only a mouse never scrolls or pinches the page by moving on it: a stylus does, as a finger. */
export const isMouse = (e: PointerEvent): boolean => e.pointerType === 'mouse';

const HELD_TAP_MS = 500;

/** Many touchpads hold the mouse button by themselves for a finger put down right after a tap. */
export const isHeldTap = (last: Release | null, e: PointerEvent): boolean =>
  last?.slid === false &&
  e.timeStamp - last.time <= HELD_TAP_MS &&
  wayOf(last.at, pointOf(e)) === 'still';

/** The browser's own click follows the up at once; a later click is a new press. */
const CLICK_AFTER_MS = 400;
export const isSlidesClick = (last: Release | null, e: MouseEvent): boolean =>
  last?.slid === true && e.timeStamp - last.time <= CLICK_AFTER_MS;

/**
 * Runs once at the next press anywhere on the screen: a pinch's second finger may land beside the
 * page, and a mouse let go there never told the page. The press being handled now has already
 * passed the document, so it is not the next one. A page that has left the screen by then has
 * nothing to end.
 */
export const onNextPress = (page: HTMLElement, run: () => void): void =>
  document.addEventListener('pointerdown', () => page.isConnected && run(), {
    capture: true,
    once: true,
  });

export const isPrimaryPress = (e: PointerEvent): boolean => e.isPrimary && e.button === 0;

const PRIMARY_BUTTON = 1;
/** The mouse let go outside the page: its up never came here. */
export const isReleased = (e: PointerEvent): boolean => e.buttons % 2 !== PRIMARY_BUTTON;
