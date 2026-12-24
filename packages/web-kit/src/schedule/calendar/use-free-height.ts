import { type RefObject, useEffect, useState } from 'react';

/** Space kept under the month for the page's bottom padding. */
const BOTTOM_GAP = 24;
/** Below this the month keeps its natural height and the page scrolls, as on a short window. */
const MIN_HEIGHT = 420;

const freeBelow = (el: HTMLElement | null): number | undefined => {
  const top = el?.getBoundingClientRect().top;
  return top === undefined ? undefined : window.innerHeight - top - BOTTOM_GAP;
};

/**
 * The height from the element's top to the bottom of the window, so the month fills the free
 * height without a scroll area of its own; undefined when there is too little room to fill.
 */
export function useFreeHeight(ref: RefObject<HTMLElement | null>): number | undefined {
  const [height, setHeight] = useState<number | undefined>(undefined);
  useEffect(() => {
    const measure = () => {
      const free = freeBelow(ref.current);
      setHeight(free !== undefined && free >= MIN_HEIGHT ? free : undefined);
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [ref]);
  return height;
}
