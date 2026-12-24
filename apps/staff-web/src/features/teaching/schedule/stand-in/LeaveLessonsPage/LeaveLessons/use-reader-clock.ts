import { useClock, useViewerTz } from '@ab/web-kit';

/** Hours in the reader's own zone and clock, as everywhere in the schedule. */
export const useReaderClock = () => ({ ...useClock(), tz: useViewerTz() });
