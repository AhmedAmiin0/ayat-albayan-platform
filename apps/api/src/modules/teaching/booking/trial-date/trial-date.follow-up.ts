import type { ScheduleChange } from '@/common/infra/events/lesson-events';
import type { Moved } from './trial-date.follow-up.types';

/** A trial moved to its new date: lesson_rescheduled from the old trial's start. */
export function movedTrial({ old, result, actorId, familyNotice }: Moved): ScheduleChange {
  const fromStartsAt = old.starts_at;
  return {
    kind: 'lesson_rescheduled',
    lessonId: result.lesson_id,
    fromStartsAt,
    actorId,
    familyNotice,
  };
}
