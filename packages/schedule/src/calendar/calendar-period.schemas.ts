import { z } from 'zod';

/** The schedule's three periods, one switch on every staff schedule. */
export const SCHEDULE_PERIODS = ['day', 'week', 'month'] as const;
export const schedulePeriodSchema = z.enum(SCHEDULE_PERIODS);
export type SchedulePeriod = z.infer<typeof schedulePeriodSchema>;
