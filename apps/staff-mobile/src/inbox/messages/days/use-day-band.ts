import { useLayoutEffect, useState } from 'react';
import { useWindowDimensions } from 'react-native';
import { dayBand } from './day-band';
import type { DayRow } from './day-separators';

/**
 * Whether an inline separator covers the floating day's place: checked on each scroll, layout,
 * viewability and rows change; a re-render only when it flips.
 */
export function useDayBand(rows: readonly DayRow[], more: boolean) {
  const { fontScale } = useWindowDimensions();
  const [covered, setCovered] = useState(false);
  // The list keeps its first handlers (onViewableItemsChanged above all): stable functions.
  const [band] = useState(() => dayBand({ rows, more, fontScale }, setCovered));
  // The rows as they are now, before the next check (the list may report viewability first).
  useLayoutEffect(() => band.sync({ rows, more, fontScale }), [band, rows, more, fontScale]);
  return {
    covered,
    viewable: band.viewable,
    scroll: band.scroll,
    layout: band.layout,
    frame: band.frame,
    chip: band.chip,
  };
}
