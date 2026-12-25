import { createScheduleView } from '@ab/client-core';
import { deviceKey } from '@ab/core';
import { asyncStateStorage } from '@/core/lib/storage/state-storage.async.adapter';

/** Each role's last period and day style, kept per device. */
export const adminScheduleView = createScheduleView(asyncStateStorage, deviceKey('scheduleAdmin'));
export const salesScheduleView = createScheduleView(asyncStateStorage, deviceKey('scheduleSales'));
export const teacherScheduleView = createScheduleView(
  asyncStateStorage,
  deviceKey('scheduleTeacher'),
);
