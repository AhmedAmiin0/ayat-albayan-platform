import { id } from '@ab/core';
import { schedulePeriodSchema, scheduleStatusSchema } from '@ab/schedule';
import { z } from 'zod';

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const isRealDay = (date: string) => !Number.isNaN(Date.parse(date));

/**
 * /sales/schedule URL state: the period (this browser's last choice when absent), its day (the
 * Riyadh day of the day view, docs/34 §4; any day of the week or month; today when absent), one
 * teacher and the status tab (all when absent). A malformed value is dropped.
 */
export const salesScheduleSearchSchema = z.object({
  period: schedulePeriodSchema.optional().catch(undefined),
  date: z.string().regex(DAY).refine(isRealDay).optional().catch(undefined),
  teacherId: id().optional().catch(undefined),
  tab: scheduleStatusSchema.exclude(['all']).optional().catch(undefined),
});
export type SalesScheduleSearch = z.infer<typeof salesScheduleSearchSchema>;
