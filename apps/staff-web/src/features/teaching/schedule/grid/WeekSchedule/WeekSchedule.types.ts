import type { LessonView, ScheduleOverview } from '@ab/schedule';
import type { UseQueryResult } from '@tanstack/react-query';
import type { BoardRow } from '@/features/teaching/schedule/overview';
import type { ScheduleSearch } from '@/features/teaching/schedule/filters/search';

export interface WeekScheduleProps {
  search: ScheduleSearch;
  onSearch: (next: ScheduleSearch) => void;
}

export interface ScheduleView {
  day: string | null;
  week: string;
  today: string;
  now: Date;
}

export interface WeekScheduleState {
  view: ScheduleView;
  overview: UseQueryResult<ScheduleOverview>;
  /** Every teacher in the window, before the filters. */
  all: ScheduleOverview['teachers'];
  shown: LessonView[];
  rows: BoardRow[];
  rowLessons: LessonView[];
  open: LessonView | undefined;
  notice: string | null;
  setNotice: (notice: string | null) => void;
  onOpen: (lesson: LessonView) => void;
  onClose: () => void;
  patch: (p: Partial<ScheduleSearch>) => void;
}
