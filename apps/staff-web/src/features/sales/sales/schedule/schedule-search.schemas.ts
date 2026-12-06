import { id } from '@ab/core';
import { scheduleStatusSchema } from '@ab/schedule';
import { z } from 'zod';

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const isRealDay = (date: string) => !Number.isNaN(Date.parse(date));

/**
 * /sales/schedule URL state: the Riyadh day (today when absent), one teacher and the status tab
 * (all when absent). A malformed value is dropped.
 */
export const salesScheduleSearchSchema = z.object({
  date: z.string().regex(DAY).refine(isRealDay).optional().catch(undefined),
  teacherId: id().optional().catch(undefined),
  tab: scheduleStatusSchema.exclude(['all']).optional().catch(undefined),
});
export type SalesScheduleSearch = z.infer<typeof salesScheduleSearchSchema>;
