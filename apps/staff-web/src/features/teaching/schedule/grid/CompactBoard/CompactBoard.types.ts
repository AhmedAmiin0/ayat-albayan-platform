import type { ScheduleStatus } from '@ab/schedule';
import type { TabOption } from '@ab/web-kit';
import type { UseQueryResult } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import type { DayLesson } from './TeacherDayBoard/TeacherDayBoard.types';

export interface CompactBoardProps<L extends DayLesson> {
  /** The day's read: its loading and error states show inside the tab. */
  query: UseQueryResult<unknown>;
  errorText: string;
  tabs: TabOption<ScheduleStatus>[];
  tab: ScheduleStatus;
  onTab: (tab: ScheduleStatus) => void;
  /** The day's or the tab's empty line; null when there are lessons to show. */
  empty: string | null;
  /** The selected tab's lessons. */
  lessons: readonly L[];
  /** One lesson's `<li>`. */
  children: (lesson: L) => ReactNode;
}
