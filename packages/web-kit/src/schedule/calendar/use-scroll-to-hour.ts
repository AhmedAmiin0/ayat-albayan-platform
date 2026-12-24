import { type RefObject, useEffect, useState } from 'react';
import { scrollBehavior } from '@ab/web-kit/lib/motion/reduced-motion';

/** Only an hour row out of sight scrolls the page; jsdom has no scrollIntoView. */
const isOutOfSight = (el: HTMLElement | null | undefined): el is HTMLElement => {
  const box = el?.getBoundingClientRect();
  const scrolls = typeof el?.scrollIntoView === 'function';
  return scrolls && box !== undefined && (box.top < 0 || box.bottom > window.innerHeight);
};

/**
 * The page is the one scroll area (docs/66 §1): the axis row of `hour` (`data-hour`) is brought
 * into view once per `week`, and only when it is out of sight. Later hours of the same week
 * are ignored, so the page does not jump while it is read.
 */
export function useScrollToHour(
  axis: RefObject<HTMLElement | null>,
  at: { hour: number; week: string },
) {
  const [first, setFirst] = useState(at);
  if (first.week !== at.week) setFirst(at);
  useEffect(() => {
    const row = axis.current?.querySelector<HTMLElement>(`[data-hour="${first.hour}"]`);
    if (isOutOfSight(row)) row.scrollIntoView({ block: 'center', behavior: scrollBehavior() });
  }, [axis, first.hour, first.week]);
}
