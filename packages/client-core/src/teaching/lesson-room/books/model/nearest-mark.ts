import { covers } from './band';
import { onOpenBook } from './book-state';
import type { BookMark, BookState, EraseTarget, PageBox, PagePoint } from './book.types';

/** The eraser reaches a ring this close on the screen (docs/74 «In the room»). */
const ERASER_REACH_PX = 24;

interface EraserAt {
  /** The tap in page units. */
  at: PagePoint;
  /** The rendered image, so the reach is measured in screen pixels. */
  box: PageBox;
}

const onScreen = (state: BookState, mark: Pick<BookMark, 'b' | 'v' | 'p'>): boolean =>
  onOpenBook(state, mark) && mark.p === state.page;

/** The id of the ring nearest the tap on the page on screen, or null when none is in reach. */
export function nearestMark(state: BookState, { at, box }: EraserAt): string | null {
  const distance = (m: BookMark) => Math.hypot((m.x - at.x) * box.w, (m.y - at.y) * box.h);
  const near = Object.entries(state.marks)
    .filter(([, m]) => onScreen(state, m) && distance(m) <= ERASER_REACH_PX)
    .toSorted(([, a], [, b]) => distance(a) - distance(b));
  return near[0]?.[0] ?? null;
}

/** The band under the tap on the page on screen, the last drawn first. */
export function bandUnder(state: BookState, at: PagePoint): string | null {
  const under = Object.entries(state.bands).filter(([, b]) => onScreen(state, b) && covers(b, at));
  return under.at(-1)?.[0] ?? null;
}

/** The eraser takes the band under the finger first, else the nearest ring in reach. */
export function eraseTarget(state: BookState, input: EraserAt): EraseTarget | null {
  const band = bandUnder(state, input.at);
  if (band !== null) return { t: 'unhl', id: band };
  const ring = nearestMark(state, input);
  return ring === null ? null : { t: 'unmark', id: ring };
}
