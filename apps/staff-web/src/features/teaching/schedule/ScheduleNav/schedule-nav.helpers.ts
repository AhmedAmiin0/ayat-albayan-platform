import type { DayStyle, WeekStyle } from '@ab/client-core';
import { t } from '@ab/web-kit';

/** The day as the detailed board by teacher or the compact list. */
export const DAY_STYLE_OPTIONS: { value: DayStyle; label: string }[] = [
  { value: 'detailed', label: t.schedule.viewDetailed },
  { value: 'compact', label: t.schedule.viewCompact },
];

/** The week as the hour calendar or the table by teacher. */
export const WEEK_STYLE_OPTIONS: { value: WeekStyle; label: string }[] = [
  { value: 'calendar', label: t.schedule.viewCalendar },
  { value: 'table', label: t.schedule.viewTable },
];
