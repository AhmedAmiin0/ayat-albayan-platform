import { useClock, useViewerTz } from '@ab/web-kit';

export function useOwnerCounts() {
  return { ...useClock(), tz: useViewerTz() };
}
