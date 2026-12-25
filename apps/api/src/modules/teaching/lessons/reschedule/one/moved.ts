import type { Occurrence } from '@ab/schedule';
import { conflict } from '@/common/http/errors';
import type { ScheduleChange } from '@/common/infra/events/lesson-events';
import type { Teacher } from '@/modules/people/teachers';
import type { LessonRow } from '@/modules/teaching/lessons/store/lesson-row';
import { resolveMeetingLink } from '@/modules/teaching/scheduling';
import type { Holder, MoveOne, Moving } from './moving.types';

export const isSameStart = (old: LessonRow, startsAt: string): boolean =>
  Date.parse(startsAt) === Date.parse(old.starts_at);

const iso = (at: string): string => new Date(at).toISOString();

/** 409 `stale_time`, with the time it has now, when the sender saw the lesson at another one. */
export function assertSeenTime(old: LessonRow, { expectedStartsAt }: MoveOne): void {
  if (expectedStartsAt === undefined || isSameStart(old, expectedStartsAt)) return;
  throw conflict('stale_time', { starts_at: iso(old.starts_at), ends_at: iso(old.ends_at) });
}

/** The new start with the lesson's own length. */
export function movedTo(old: LessonRow, startsAt: string): Occurrence {
  const start = new Date(startsAt);
  const length = Date.parse(old.ends_at) - Date.parse(old.starts_at);
  return { starts_at: start, ends_at: new Date(start.getTime() + length) };
}

const isSameHourStandIn = (old: LessonRow, { body, standIn }: Moving): boolean =>
  standIn === true && isSameStart(old, body.startsAt);

/**
 * The link of a lesson that changes hands: a substitute brings their own fixed one (R-LES-01, issue
 * B8); given back, it is the link that the course's other lessons have (docs/81 §5.4).
 */
export function linkWith(teacher: Pick<Teacher, 'id' | 'meeting_link'>, old: LessonRow) {
  if (teacher.id !== old.stand_in_for) return teacher.meeting_link;
  return resolveMeetingLink({
    explicit: old.rule?.meeting_link,
    studentOverrides: old.lesson_students.map((s) => s.student?.meeting_link_override ?? null),
    teacherLink: teacher.meeting_link,
  });
}

/** The teacher and the family hear the move (ScheduleNotices). */
export function movedNotice(old: LessonRow, lessonId: string, moving: Moving): ScheduleChange {
  return {
    kind: 'lesson_rescheduled',
    lessonId,
    fromStartsAt: old.starts_at,
    actorId: moving.actor.id,
    ...(isSameHourStandIn(old, moving) ? { standInFrom: old.teacher_id } : {}),
  };
}

/** A stand-in at the same hour is news of who teaches, so the confirmation names them. */
export const namedIn = (old: LessonRow, moving: Moving, { display_name_ar: name }: Holder) =>
  isSameHourStandIn(old, moving) && name ? { teacherName: name } : {};

/** What a stand-in adds to the new row; at another hour there is no confirmation to keep. */
export function standInMarks(old: LessonRow, { body, standIn }: Moving) {
  if (!standIn) return {};
  const keeps = old.status === 'confirmed' && isSameStart(old, body.startsAt);
  return { stand_in_for: old.teacher_id, ...(keeps ? { keep_confirmed: true as const } : {}) };
}
