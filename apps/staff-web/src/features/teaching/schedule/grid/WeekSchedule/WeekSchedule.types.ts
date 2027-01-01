import type { LessonView, ScheduleMonth, ScheduleOverview } from '@ab/schedule';
import type { UseQueryResult } from '@tanstack/react-query';
import type { ScheduleSearch } from '@/features/teaching/schedule/filters/search';
import type { AdminView } from '@/features/teaching/schedule/view';

export interface WeekScheduleProps {
  search: ScheduleSearch;
  onSearch: (next: ScheduleSearch) => void;
}

/** What is drawn under the switch: one per period and style. */
export type ScheduleMode = 'detailed' | 'compact' | 'calendar' | 'table' | 'month';

/** What every body reads: the URL, both answers and the page's handlers. */
export interface BodyProps {
  mode: ScheduleMode;
  view: AdminView;
  search: ScheduleSearch;
  today: string;
  now: Date;
  overview: UseQueryResult<ScheduleOverview>;
  month: UseQueryResult<ScheduleMonth>;
  onSearch: (patch: Partial<ScheduleSearch>) => void;
  onOpen: (lesson: LessonView) => void;
  onDay: (date: string) => void;
}
