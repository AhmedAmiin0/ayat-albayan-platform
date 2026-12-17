import { useLayoutEffect, useState } from 'react';

/**
 * The UI's own page render time (docs/73 «Page render ≤ 50 ms»): from the first render of a page
 * component until the frame that paints it is done, read by the performance spec as
 * `mushaf-render`. The first frame callback runs before that paint, the second after it, so the
 * measure ends there rather than at commit (which would leave out style, layout and paint).
 */
export function useRenderMeasure(): void {
  const [start] = useState(() => performance.now());
  useLayoutEffect(() => {
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => void performance.measure('mushaf-render', { start }));
    });
    return () => cancelAnimationFrame(frame);
  }, [start]);
}
