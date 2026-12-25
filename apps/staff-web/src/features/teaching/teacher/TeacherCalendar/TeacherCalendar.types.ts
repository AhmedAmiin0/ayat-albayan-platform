import type { SchedulePeriod } from '@ab/schedule';
import type { ReactNode } from 'react';

export interface TeacherCalendarProps {
  /** The URL's period; absent: the one this browser last showed. */
  period?: SchedulePeriod | undefined;
  onPeriod: (period: SchedulePeriod) => void;
}

/** What each period's page gets from the calendar. */
export interface PeriodPage {
  toggle: ReactNode;
  day: string;
  onDate: (date: string) => void;
  onDay: (date: string) => void;
}
