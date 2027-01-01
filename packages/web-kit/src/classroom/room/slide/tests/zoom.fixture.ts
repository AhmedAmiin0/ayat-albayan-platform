import { act } from '@testing-library/react';
import { vi } from 'vitest';

/** Test data only: jsdom has no visual viewport, so a page zoomed by a pinch is given one. */
export function aViewport(scale: number) {
  const viewport = Object.assign(new EventTarget(), { scale });
  vi.stubGlobal('visualViewport', viewport);
  return {
    zoomTo: (next: number) =>
      act(() => {
        viewport.scale = next;
        viewport.dispatchEvent(new Event('resize'));
      }),
  };
}
