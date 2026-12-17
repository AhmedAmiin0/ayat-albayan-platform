import type { LessonView, ScheduleOverview } from '@ab/schedule';
import type { UseQueryResult } from '@tanstack/react-query';
import type { ScheduleSearch } from '@/features/teaching/schedule/filters/search';

export interface CompactDayProps {
  /** The page's GET /lessons/overview for the day. */
  query: UseQueryResult<ScheduleOverview>;
  search: ScheduleSearch;
  onSearch: (patch: Partial<ScheduleSearch>) => void;
  /** Opens the admin lesson drawer. */
  onOpen: (lesson: LessonView) => void;
}
