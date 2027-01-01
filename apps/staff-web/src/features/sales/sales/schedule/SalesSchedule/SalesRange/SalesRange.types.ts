import type { SalesScheduleLesson, SalesScheduleRange } from '@ab/shared';
import type { SchedulePeriod } from '@ab/schedule';
import type { UseQueryResult } from '@tanstack/react-query';

export interface SalesRangeProps {
  period: Exclude<SchedulePeriod, 'day'>;
  query: UseQueryResult<SalesScheduleRange>;
  /** Any day of the week or month shown. */
  date: string;
  /** Today in the viewer's zone. */
  today: string;
  now: Date;
  onOpen: (lesson: SalesScheduleLesson) => void;
  onDay: (date: string) => void;
}
