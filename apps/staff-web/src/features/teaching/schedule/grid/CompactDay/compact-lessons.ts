import type { LessonView, ScheduleOverview } from '@ab/schedule';

/**
 * The compact day's lessons, as on the sales schedule: cancelled ones stay for their tab, a moved
 * one shows only at its new time; the picked teachers' only (none picked = everyone). Undefined
 * while the day loads.
 */
export function compactLessons(
  day: ScheduleOverview | undefined,
  teachers: readonly string[] | undefined,
): LessonView[] | undefined {
  return day?.lessons.filter(
    (l) => l.status !== 'rescheduled' && (teachers?.includes(l.teacher.id) ?? true),
  );
}
