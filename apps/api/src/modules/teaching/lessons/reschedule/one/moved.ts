import type { Occurrence } from '@ab/schedule';
import type { ScheduleChange } from '@/common/infra/events/lesson-events';
import type { LessonRow } from '@/modules/teaching/lessons/store/lesson-row';
import type { Moving } from './moving.types';

export const isSameStart = (old: LessonRow, startsAt: string): boolean =>
  Date.parse(startsAt) === Date.parse(old.starts_at);

/** The new start with the lesson's own length. */
export function movedTo(old: LessonRow, startsAt: string): Occurrence {
  const start = new Date(startsAt);
  const length = Date.parse(old.ends_at) - Date.parse(old.starts_at);
  return { starts_at: start, ends_at: new Date(start.getTime() + length) };
}

/** The teacher and the family hear the move (ScheduleNotices). */
export function movedNotice(old: LessonRow, lessonId: string, moving: Moving): ScheduleChange {
  const isSameHour = moving.standIn === true && isSameStart(old, moving.body.startsAt);
  return {
    kind: 'lesson_rescheduled',
    lessonId,
    fromStartsAt: old.starts_at,
    actorId: moving.actor.id,
    ...(isSameHour ? { standInFrom: old.teacher_id } : {}),
  };
}

/** What a stand-in adds to the new row; at another hour there is no confirmation to keep. */
export function standInMarks(old: LessonRow, { body, standIn }: Moving) {
  if (!standIn) return {};
  const keeps = old.status === 'confirmed' && isSameStart(old, body.startsAt);
  return { stand_in_for: old.teacher_id, ...(keeps ? { keep_confirmed: true as const } : {}) };
}
