import { useClock, useViewerTz } from '@ab/web-kit';
import type { TouchedCountsProps } from './TouchedCounts.types';
import { touchedCounts, touchedMore, touchedRows } from './touched-words';

export function useTouchedCounts({ touched }: TouchedCountsProps) {
  const clock = { ...useClock(), tz: useViewerTz() };
  const counts = touchedCounts(touched);
  return {
    counts,
    none: counts.length === 0,
    rows: touchedRows(touched, clock),
    more: touchedMore(touched),
  };
}
