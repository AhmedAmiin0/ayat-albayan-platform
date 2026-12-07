import type { SalesScheduleLesson } from '@ab/shared';
import { SCHEDULE_STATUSES, scheduleStatusCounts, type ScheduleStatus } from '@ab/schedule';
import { t, type TabOption } from '@ab/web-kit';

export const SCHEDULE_TABS_ID = 'sales-schedule-status';

/** The pending tab reads "needs confirmation" only while it is required, else "upcoming". */
const pendingWord = (required: boolean): string =>
  required ? t.sales.academySchedule.status.scheduled : t.lessons.noConfirm.scheduledShort;

/** The counts come from the whole loaded day; none while it loads. */
export function scheduleTabs(
  lessons: readonly SalesScheduleLesson[] | undefined,
  required: boolean,
): TabOption<ScheduleStatus>[] {
  const words = { ...t.sales.academySchedule.status, scheduled: pendingWord(required) };
  const counts = lessons ? scheduleStatusCounts(lessons) : undefined;
  return SCHEDULE_STATUSES.map((value) => ({
    value,
    label: words[value],
    ...(counts && { count: counts[value] }),
  }));
}

/** The day's own empty line, else the tab's, else null when there is a board to show. */
export function emptyTitle(view: {
  day: { lessons: readonly SalesScheduleLesson[] } | undefined;
  shown: number;
  teacher: string | undefined;
}): string | null {
  const s = t.sales.academySchedule;
  if (view.day?.lessons.length === 0) return view.teacher ? s.emptyTeacher : s.empty;
  return view.shown === 0 ? s.status.empty : null;
}
