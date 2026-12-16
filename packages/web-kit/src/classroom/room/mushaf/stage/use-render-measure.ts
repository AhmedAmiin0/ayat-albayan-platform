import { useLayoutEffect, useState } from 'react';

/**
 * The UI's own page render time (docs/73 «Page render ≤ 50 ms»): from the first render of a page
 * component to its drawn DOM, read by the performance spec as `mushaf-render`.
 */
export function useRenderMeasure(): void {
  const [start] = useState(() => performance.now());
  useLayoutEffect(() => void performance.measure('mushaf-render', { start }), [start]);
}
