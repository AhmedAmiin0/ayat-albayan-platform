import type { ExpiryClock } from '@ab/client-core';
import { useNow } from '@ab/mobile-kit';
import { useViewerTz } from '@/core/lib/clock';
import { useLinkDays } from '@/short-links/api/link-hooks';

/** The viewer's clock and the server's purge days: what the expiry words need. */
export function useLinkViewer(): ExpiryClock {
  const { purgeDays } = useLinkDays();
  return { now: useNow(), tz: useViewerTz(), purgeDays };
}
