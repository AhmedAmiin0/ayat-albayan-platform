import type { LessonStatus } from '@ab/catalog';
import { SCHEDULE_STATUSES, scheduleStatusCounts, type ScheduleStatus } from '@ab/schedule';
import { t, type TabOption } from '@ab/web-kit';

/** The compact day's tab strip; a page shows one. */
export const SCHEDULE_TABS_ID = 'schedule-status';

/** The pending tab reads "needs confirmation" only while it is required, else "upcoming". */
const pendingWord = (required: boolean): string =>
  required ? t.sales.academySchedule.status.scheduled : t.lessons.noConfirm.scheduledShort;

/** The counts come from the whole loaded day; none while it loads. */
export function scheduleTabs(
  lessons: readonly { status: LessonStatus }[] | undefined,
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

/**
 * The day's own empty line (one picked teacher: hers), else the tab's, else null when there is a
 * board to show.
 */
export function emptyTitle(view: {
  day: readonly unknown[] | undefined;
  shown: number;
  oneTeacher: boolean;
}): string | null {
  const s = t.sales.academySchedule;
  if (view.day?.length === 0) return view.oneTeacher ? s.emptyTeacher : s.empty;
  return view.shown === 0 ? s.status.empty : null;
}
