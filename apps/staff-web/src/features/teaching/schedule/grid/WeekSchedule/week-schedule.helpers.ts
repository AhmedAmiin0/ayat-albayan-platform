import type { SchedulePeriod } from '@ab/schedule';
import { weekStart, weekWindowIn } from '@ab/time';
import type { Window } from '@ab/web-kit';
import { dayWindow } from '@/features/teaching/schedule/overview';
import type { AdminView } from '@/features/teaching/schedule/view';
import type { ScheduleMode } from './WeekSchedule.types';

export const MODE: Readonly<Record<SchedulePeriod, (view: AdminView) => ScheduleMode>> = {
  day: (view) => view.dayStyle,
  week: (view) => view.weekStyle,
  month: () => 'month',
};

/** GET /lessons/overview of the shown day or week; the month reads GET /lessons/month instead. */
export const OVERVIEW_WINDOW: Readonly<
  Record<SchedulePeriod, (date: string, tz: string) => Window>
> = {
  day: dayWindow,
  week: (date, tz) => weekWindowIn(weekStart(date), tz),
  month: dayWindow,
};
