import { useClock, useViewerTz } from '@ab/web-kit';
import type { TouchedCountsProps } from './TouchedCounts.types';
import { touchedCounts, touchedMore, touchedRows, touchedZone } from './touched-words';

export function useTouchedCounts({ touched, tz }: TouchedCountsProps) {
  const viewerTz = useViewerTz();
  const clock = { ...useClock(), tz: tz ?? viewerTz };
  const counts = touchedCounts(touched);
  return {
    counts,
    none: counts.length === 0,
    rows: touchedRows(touched, clock),
    more: touchedMore(touched),
    zone: touchedZone(tz, viewerTz),
  };
}
