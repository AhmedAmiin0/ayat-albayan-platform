import { z } from 'zod';

/** A day's lesson tabs: every lesson, waiting for confirmation, confirmed, cancelled. */
export const SCHEDULE_STATUSES = ['all', 'scheduled', 'confirmed', 'cancelled'] as const;
export const scheduleStatusSchema = z.enum(SCHEDULE_STATUSES);
export type ScheduleStatus = z.infer<typeof scheduleStatusSchema>;
