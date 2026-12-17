import { useLayoutEffect, useState } from 'react';

/**
 * The UI's own page render time (docs/73 «Page render ≤ 50 ms»): from the first render of a page
 * component until the frame that paints it is done, read by the performance spec as
 * `mushaf-render`. The frame callback runs just before that paint and a task queued from it runs
 * just after, so the measure includes style, layout and paint but not the wait for a later frame.
 */
export function useRenderMeasure(): void {
  const [start] = useState(() => performance.now());
  useLayoutEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const end = () => void performance.measure('mushaf-render', { start });
    const frame = requestAnimationFrame(() => {
      timer = setTimeout(end, 0);
    });
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
    };
  }, [start]);
}
