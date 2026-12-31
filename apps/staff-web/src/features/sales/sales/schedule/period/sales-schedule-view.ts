import { deviceKey } from '@ab/core';
import { webScheduleView } from '@/lib/schedule-view';

/** The assistant's schedule opens on the academy's day until she picks another period. */
export const salesScheduleView = webScheduleView(deviceKey('scheduleSales'));
