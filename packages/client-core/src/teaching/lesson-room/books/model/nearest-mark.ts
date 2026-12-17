import { onOpenBook } from './book-state';
import type { BookMark, BookState, PageBox, PagePoint } from './book.types';

/** The eraser reaches a ring this close on the screen (docs/74 «In the room»). */
export const ERASER_REACH_PX = 24;

interface EraserAt {
  /** The tap in page units. */
  at: PagePoint;
  /** The rendered image, so the reach is measured in screen pixels. */
  box: PageBox;
}

const onScreen = (state: BookState, mark: BookMark): boolean =>
  onOpenBook(state, mark) && mark.p === state.page;

/** The id of the ring nearest the tap on the page on screen, or null when none is in reach. */
export function nearestMark(state: BookState, { at, box }: EraserAt): string | null {
  const distance = (m: BookMark) => Math.hypot((m.x - at.x) * box.w, (m.y - at.y) * box.h);
  const near = Object.entries(state.marks)
    .filter(([, m]) => onScreen(state, m) && distance(m) <= ERASER_REACH_PX)
    .toSorted(([, a], [, b]) => distance(a) - distance(b));
  return near[0]?.[0] ?? null;
}
