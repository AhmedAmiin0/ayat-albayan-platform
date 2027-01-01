import { z } from 'zod';
import type { ScheduleChange } from '@/common/infra/events/lesson-events';
import type { Planned } from '@/modules/teaching/booking/course-change/course-change.planner';
import {
  hasStandIn,
  lostLessonNotices,
  type LostLesson,
} from '@/modules/teaching/schedule-notices';

// Both teacher and family hear any reschedule; pure, CourseChangeNotices announces it.

/** A lesson the change moved or added: its id and start. */
interface Timed {
  id: string;
  starts_at: string;
}

/** What a course change tells, read before its write (CourseChange). */
export interface CourseTold {
  /** The open lessons it moves (they become rescheduled). */
  moved: readonly LostLesson[];
  /** The new rules' lessons. */
  added: readonly Timed[];
  actorId: string;
  /** The course's student(s): the new teacher's teacher_new_student names them. */
  studentIds: readonly string[];
  /** The rest of the course goes to another teacher. */
  teacherChanged: boolean;
  /** Whose the course is after the change. */
  teacherId: string;
}

const ADDED = z.object({
  new_rules: z.array(
    z.object({ lessons: z.array(z.object({ id: z.string(), starts_at: z.string() })) }),
  ),
});

/** change_course's new lessons (changePayload's new_rules[].lessons); none when absent. */
export function addedLessons(payload: unknown): Timed[] {
  const parsed = ADDED.safeParse(payload);
  return parsed.success ? parsed.data.new_rules.flatMap((r) => r.lessons) : [];
}

interface ToldInput {
  planned: Planned;
  payload: Record<string, unknown>;
  actorId: string;
  teacherId: string | undefined;
}

/** The change overtakes a planned hand-over: another teacher loses lessons, named or not. */
function takesLessons({ all, moved }: Planned, teacherId: string | undefined): boolean {
  const others = new Set(all.filter((r) => r.teacher_id !== teacherId).map((r) => r.id));
  return moved.some(({ rule_id }) => rule_id !== null && others.has(rule_id));
}

/** Who hears the change (CourseChangeNotices): the moved and new lessons, a new teacher. */
export function toldOf({ planned, payload, actorId, teacherId }: ToldInput): CourseTold {
  const current = planned.active[0]?.teacher_id;
  const booked = teacherId ?? current;
  const teacherChanged = booked !== current || takesLessons(planned, booked);
  const added = addedLessons(payload);
  const studentIds = [planned.sub.student_id];
  const who = { actorId, studentIds, teacherId: booked ?? '', teacherChanged };
  return { moved: planned.moved, added, ...who };
}

const at = (l: Timed): number => Date.parse(l.starts_at);
export const earliest = (lessons: readonly Timed[]): Timed[] =>
  [...lessons].sort((a, b) => at(a) - at(b));

/**
 * The move the family hears: the first moved lesson whose start the new days do not keep → the
 * first new lesson the old days did not hold (Sun + Tue → Sun + Wed: Tue → Wed, never «Sun → Sun»).
 * Null when no start changed (a new teacher on the same days and times).
 */
export function courseMove(told: Pick<CourseTold, 'moved' | 'added'>) {
  const olds = new Set(told.moved.map(at));
  const news = new Set(told.added.map(at));
  const from = earliest(told.moved).find((l) => !news.has(at(l)));
  const to = earliest(told.added).find((l) => !olds.has(at(l)));
  return from && to ? { from, to } : null;
}

/**
 * The teachers' lesson_cancelled: the old teacher's for the first lesson they no longer hold; while
 * somebody stands in, one for each teacher who loses lessons (lostLessonNotices), also when only
 * the days change.
 */
function lostNotices(told: CourseTold): ScheduleChange[] {
  const { moved, teacherId, actorId, teacherChanged } = told;
  if (hasStandIn(moved)) return lostLessonNotices({ lost: moved, teacherId, actorId });
  const [lost] = teacherChanged ? earliest(moved) : [];
  return lost
    ? [{ kind: 'lesson_cancelled', lessonId: lost.id, actorId, audience: 'teacher' }]
    : [];
}

/**
 * The ScheduleChanges announced after the commit. The same teacher: ONE lesson_rescheduled, to
 * the teacher and the family. A new teacher: the family's lesson_rescheduled alone (when a start
 * changed; its template names no teacher) and the old teacher's lesson_cancelled (lostNotices);
 * the new teacher hears it by teacher_new_student (TeacherAlert).
 * familyNotice: FamilyMoveNotice's choice (the booking confirmation was dropped).
 */
export function courseChanges(told: CourseTold, familyNotice: boolean): ScheduleChange[] {
  const { actorId } = told;
  const move = courseMove(told);
  const moved: ScheduleChange[] = [];
  if (move) {
    moved.push({
      kind: 'lesson_rescheduled',
      lessonId: move.to.id,
      fromStartsAt: move.from.starts_at,
      actorId,
      familyNotice,
    });
  }
  const heard = told.teacherChanged
    ? moved.map((change) => ({ ...change, audience: 'family' as const }))
    : moved;
  return [...heard, ...lostNotices(told)];
}
