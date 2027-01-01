import type { DayStyle, WeekStyle } from '@ab/client-core';
import type { SchedulePeriod } from '@ab/schedule';
import type { AdminView } from '@/features/teaching/schedule/view';

export interface ScheduleNavProps {
  view: AdminView;
  /** Today's date in the viewer's zone. */
  today: string;
  onPeriod: (period: SchedulePeriod) => void;
  onDayStyle: (style: DayStyle) => void;
  onWeekStyle: (style: WeekStyle) => void;
  onStep: (by: number) => void;
  onToday: () => void;
}
