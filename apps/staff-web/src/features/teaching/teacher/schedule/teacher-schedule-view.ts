import { webScheduleView } from '@/lib/schedule-view';

/** A browser that never chose opens her week, the calendar's landing before the switch. */
export const teacherScheduleView = webScheduleView('ab.schedule.teacher', { period: 'week' });
