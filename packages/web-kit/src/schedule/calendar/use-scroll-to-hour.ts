import { type RefObject, useEffect } from 'react';
import { scrollBehavior } from '@ab/web-kit/lib/motion/reduced-motion';

/** Only an hour row out of sight scrolls the page; jsdom has no scrollIntoView. */
const isOutOfSight = (el: HTMLElement | null | undefined): el is HTMLElement => {
  const box = el?.getBoundingClientRect();
  const scrolls = typeof el?.scrollIntoView === 'function';
  return scrolls && box !== undefined && (box.top < 0 || box.bottom > window.innerHeight);
};

/**
 * The page is the one scroll area (docs/66 §1): the axis row of `hour` (`data-hour`) is brought
 * into view once per `week`, and only when it is out of sight.
 */
export function useScrollToHour(
  axis: RefObject<HTMLElement | null>,
  at: { hour: number; week: string },
) {
  useEffect(() => {
    const row = axis.current?.querySelector<HTMLElement>(`[data-hour="${at.hour}"]`);
    if (isOutOfSight(row)) row.scrollIntoView({ block: 'center', behavior: scrollBehavior() });
  }, [axis, at.hour, at.week]);
}
