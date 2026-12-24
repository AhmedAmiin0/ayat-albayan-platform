import { schedulePeriodSchema } from '@ab/schedule';
import { z } from 'zod';

/** The day as the detailed agenda by teacher or the compact list over all teachers. */
export const DAY_STYLES = ['detailed', 'compact'] as const;
export const dayStyleSchema = z.enum(DAY_STYLES);
export type DayStyle = z.infer<typeof dayStyleSchema>;

/** The week as a calendar with an hour axis or (web) the table by teacher. */
export const WEEK_STYLES = ['calendar', 'table'] as const;
export const weekStyleSchema = z.enum(WEEK_STYLES);
export type WeekStyle = z.infer<typeof weekStyleSchema>;

/** What a device keeps; a missing or broken field falls back to its default. */
export const savedScheduleViewSchema = z.object({
  period: schedulePeriodSchema.catch('day'),
  dayStyle: dayStyleSchema.catch('detailed'),
  weekStyle: weekStyleSchema.catch('calendar'),
});
export type SavedScheduleView = z.infer<typeof savedScheduleViewSchema>;
