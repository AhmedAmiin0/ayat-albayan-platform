import { createInboxDensity, useInboxCompact } from '@ab/client-core';
import { asyncDensityStorage } from './density-storage.async.adapter';

/** The compact list choice, kept per device. */
export const inboxDensity = createInboxDensity(asyncDensityStorage);

export const useCompactList = (): boolean => useInboxCompact(inboxDensity);
