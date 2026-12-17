import type { LessonView, ScheduleOverview } from '@ab/schedule';
import type { UseQueryResult } from '@tanstack/react-query';
import type { ScheduleSearch } from '@/features/teaching/schedule/filters/search';
import type { BoardRow } from '@/features/teaching/schedule/overview';

export interface WeekScheduleProps {
  search: ScheduleSearch;
  onSearch: (next: ScheduleSearch) => void;
}

export interface BodyProps {
  query: UseQueryResult<ScheduleOverview>;
  /** Filtered teachers with their shown lessons. */
  rows: BoardRow[];
  view: { day: string | null; week: string; today: string; now: Date };
  onOpen: (lesson: LessonView) => void;
}
