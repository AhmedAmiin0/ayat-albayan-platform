import { useSyncExternalStore } from 'react';

/** A browser may leave a scale a hair above 1 after zooming back out. */
const NOT_ZOOMED = 1.01;
const viewport = (): VisualViewport | null | undefined => window.visualViewport;

function subscribe(onChange: () => void): () => void {
  const seen = viewport();
  seen?.addEventListener('resize', onChange);
  return () => seen?.removeEventListener('resize', onChange);
}

const read = (): boolean => (viewport()?.scale ?? 1) > NOT_ZOOMED;

/** True while the page is pinched larger, so part of it lies outside the screen. */
export function useZoomedIn(): boolean {
  return useSyncExternalStore(subscribe, read, () => false);
}
