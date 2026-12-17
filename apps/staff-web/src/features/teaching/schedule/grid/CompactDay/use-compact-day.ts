import { byScheduleStatus, type ScheduleStatus } from '@ab/schedule';
import { useLessonStatusText } from '@ab/web-kit';
import { emptyTitle, scheduleTabs } from '@/features/teaching/schedule/grid/status-tabs';
import type { CompactDayProps } from './CompactDay.types';
import { compactLessons } from './compact-lessons';

export function useCompactDay({ query, search, onSearch }: CompactDayProps) {
  const { required } = useLessonStatusText();
  const tab: ScheduleStatus = search.tab ?? 'all';
  const day = compactLessons(query.data, search.teachers);
  const shown = byScheduleStatus(day ?? [], tab);
  return {
    tab,
    tabs: scheduleTabs(day, required),
    shown,
    teachers: query.data?.teachers ?? [],
    empty: emptyTitle({ day, shown: shown.length, oneTeacher: search.teachers?.length === 1 }),
    setTab: (next: ScheduleStatus) => onSearch({ tab: next === 'all' ? undefined : next }),
    setTeachers: (ids: string[]) => onSearch({ teachers: ids.length > 0 ? ids : undefined }),
  };
}
