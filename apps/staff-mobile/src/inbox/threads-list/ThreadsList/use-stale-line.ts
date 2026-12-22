import { t } from '@ab/mobile-kit';
import { useClockCycle, useViewerTz } from '@/core/lib/clock';
import { clockAt } from '@/inbox/shared/format';

/** «Last updated» once a refresh failed over a list already shown. */
export function useStaleLine(stale: boolean, updatedAt: number): string | undefined {
  const at = clockAt(updatedAt, useClockCycle(), useViewerTz());
  return stale ? t.mobile.lastUpdated.replace('{time}', at) : undefined;
}
