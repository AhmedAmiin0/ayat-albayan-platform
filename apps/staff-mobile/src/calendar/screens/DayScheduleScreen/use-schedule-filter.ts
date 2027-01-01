import { useState } from 'react';
import type { TeacherFilter } from '@/calendar/overview/overview';
import { ALL_TEACHERS, filterChips, filterCount } from '@/calendar/overview/schedule-filter';

/** The teacher filters and their sheet; the chips name a picked teacher from `teachers`. */
export function useScheduleFilter(teachers: readonly { id: string; name: string }[]) {
  const [filter, setFilter] = useState<TeacherFilter>(ALL_TEACHERS);
  const [open, setOpen] = useState(false);
  const names = new Map(teachers.map((tc) => [tc.id, tc.name]));
  return {
    filter,
    setFilter,
    open,
    show: () => setOpen(true),
    hide: () => setOpen(false),
    count: filterCount(filter),
    chips: filterChips(filter, setFilter, names),
    teachers,
  };
}
