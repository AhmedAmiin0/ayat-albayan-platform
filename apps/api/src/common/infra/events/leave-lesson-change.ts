import type { LeaveLessonChange, ScheduleChange } from './schedule-change';

export const isLeaveLessonChange = (change?: ScheduleChange): change is LeaveLessonChange =>
  change?.kind === 'lesson_kept' ||
  (change?.kind === 'lesson_rescheduled' && change.standInFrom !== undefined);
