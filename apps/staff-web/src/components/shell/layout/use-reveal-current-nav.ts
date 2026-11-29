import { useEffect, useRef, type ReactNode, type RefObject } from 'react';
import { scrollIntoViewIfAble } from '@/lib/dom/scroll-into-view';

/**
 * Keeps the sidebar's current item in view; only the nav scrolls, so the logo stays. `nav`
 * changes when its counts arrive, which shifts the items.
 */
export function useRevealCurrentNav(
  pathname: string | undefined,
  nav: ReactNode,
): RefObject<HTMLElement | null> {
  const aside = useRef<HTMLElement>(null);
  useEffect(() => {
    const current = aside.current?.querySelector('nav [aria-current="page"]');
    if (current) scrollIntoViewIfAble(current, { block: 'nearest', inline: 'nearest' });
  }, [pathname, nav]);
  return aside;
}
