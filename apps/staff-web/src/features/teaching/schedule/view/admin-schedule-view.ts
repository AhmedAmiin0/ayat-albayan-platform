import { deviceKey } from '@ab/core';
import { webScheduleView } from '@/lib/schedule-view';

/** A browser that never chose keeps the old landing: this week by teacher. */
export const adminScheduleView = webScheduleView(deviceKey('scheduleAdmin'), {
  period: 'week',
  weekStyle: 'table',
});
