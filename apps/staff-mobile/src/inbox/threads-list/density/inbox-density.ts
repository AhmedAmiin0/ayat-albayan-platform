import { createInboxDensity, useInboxCompact } from '@ab/client-core';
import { asyncStateStorage } from '@/core/lib/storage/state-storage.async.adapter';

/** The compact list choice, kept per device. */
export const inboxDensity = createInboxDensity(asyncStateStorage);

export const useCompactList = (): boolean => useInboxCompact(inboxDensity);
