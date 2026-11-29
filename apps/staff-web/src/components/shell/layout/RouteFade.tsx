import type { ReactNode } from 'react';
import { useRouteFade } from './use-route-fade';

/**
 * Fades the page content up on every navigation. It replays
 * a Web Animation instead of re-keying, so the route below keeps its state, focus and scroll.
 * No motion under `prefers-reduced-motion: reduce`, and nothing where `Element.animate` is missing.
 */
export function RouteFade({ children }: { children: ReactNode }) {
  const ref = useRouteFade();
  return (
    // A growing flex column: a screen may give one box the rest of the frame (`flex-1 min-h-0`).
    <div ref={ref} data-route-fade className="flex min-w-0 flex-1 flex-col">
      {children}
    </div>
  );
}
