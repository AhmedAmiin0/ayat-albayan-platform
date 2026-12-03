import type { LessonView, ScheduleOverview } from '@ab/schedule';
import type { UseQueryResult } from '@tanstack/react-query';
import type { BoardRow } from '@/features/teaching/schedule/overview';
import type { ScheduleView } from '@/features/teaching/schedule/grid/WeekSchedule/WeekSchedule.types';

export interface ScheduleBodyProps {
  query: UseQueryResult<ScheduleOverview>;
  /** Filtered teachers with their shown lessons. */
  rows: BoardRow[];
  /** Every shown lesson of those rows, for the week grid. */
  lessons: LessonView[];
  view: ScheduleView;
  onOpen: (lesson: LessonView) => void;
}
