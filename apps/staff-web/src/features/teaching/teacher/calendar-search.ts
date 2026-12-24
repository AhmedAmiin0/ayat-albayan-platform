import { SCHEDULE_PERIODS, schedulePeriodSchema } from '@ab/schedule';
import { z } from 'zod';

// Her day, week or month; a plain link opens the period this browser last showed.

export const CALENDAR_PERIODS = SCHEDULE_PERIODS;

/** Optional; junk reads as none, not an error. */
const calendarSearch = z.object({ period: schedulePeriodSchema.optional().catch(undefined) });
export type TeacherCalendarSearch = z.infer<typeof calendarSearch>;

export const parseTeacherCalendarSearch = (
  search: Record<string, unknown>,
): TeacherCalendarSearch => calendarSearch.parse(search);
