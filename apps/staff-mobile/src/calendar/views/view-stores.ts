import { createScheduleView } from '@ab/client-core';
import { asyncStateStorage } from '@/core/lib/storage/state-storage.async.adapter';

/** Each role's last period and day style, kept per device. */
export const adminScheduleView = createScheduleView(asyncStateStorage, 'ab.schedule.admin');
export const salesScheduleView = createScheduleView(asyncStateStorage, 'ab.schedule.sales');
export const teacherScheduleView = createScheduleView(asyncStateStorage, 'ab.schedule.teacher');
