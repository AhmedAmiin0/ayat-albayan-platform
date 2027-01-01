import { webScheduleView } from '@/lib/schedule-view';

/** A browser that never chose keeps the old landing: this week by teacher. */
export const adminScheduleView = webScheduleView('ab.schedule.admin', {
  period: 'week',
  weekStyle: 'table',
});
