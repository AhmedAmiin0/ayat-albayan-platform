import type { createScheduleView } from '@ab/client-core';

/** The key-value storage a saved schedule view is kept in. */
export type ScheduleStorage = Parameters<typeof createScheduleView>[0];
