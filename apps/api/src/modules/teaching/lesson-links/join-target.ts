import type { LessonStatus } from '@ab/catalog';
import {
  lessonAcademyDefault,
  meetingModeOf,
  usesPlatform,
  type AcademyMeetingSwitches,
} from '@ab/schedule';
import type { TeacherJoinTarget } from '@ab/shared';
import { z } from 'zod';
import { JOIN_GRACE_MS } from './join-token';

// Where GET /join/:token sends the teacher. Never an open redirect: the only
// targets are the lesson's own stored link (written by staff, http(s) without credentials) or our
// own classroom page on the web origin. Pure.

/** The lesson as the join link reads it at click time. */
export interface JoinLesson {
  id: string;
  teacher_id: string;
  status: LessonStatus;
  ends_at: string;
  meeting_link: string | null;
  /** teachers.meeting_mode (migration 490): null = the academy default. */
  meeting_mode: string | null;
  /** Its schedule rule's package: a trial follows settings.trial_lessons_platform. */
  package: string | null;
}

interface JoinContext {
  /** The token's teacher: the lesson must still be theirs. */
  teacherId: string;
  /** The academy defaults of a teacher whose meeting_mode is null (lessonAcademyDefault). */
  academy: AcademyMeetingSwitches;
  /** The web app's origin (the first of WEB_ORIGIN): the host of /classroom/<id>. */
  origin: string;
  now: Date;
}

/** A lesson that was cancelled or moved has no room to join. */
const GONE: ReadonlySet<LessonStatus> = new Set<LessonStatus>([
  'cancelled_by_teacher',
  'cancelled_by_admin',
  'rescheduled',
]);

const webUrl = z.url({ protocol: /^https?$/ });

/** The stored link when it is a plain http(s) URL (no user:password); null otherwise. */
export function storedLink(link: string | null): string | null {
  const parsed = webUrl.safeParse((link ?? '').trim());
  if (!parsed.success) return null;
  const u = new URL(parsed.data);
  return u.username === '' && u.password === '' ? u.toString() : null;
}

/** Still the token's teacher's lesson, neither cancelled nor moved, and not long over. */
const stillOpen = (lesson: JoinLesson, ctx: Pick<JoinContext, 'teacherId' | 'now'>): boolean =>
  lesson.teacher_id === ctx.teacherId &&
  !GONE.has(lesson.status) &&
  Date.parse(lesson.ends_at) + JOIN_GRACE_MS > ctx.now.getTime();

const joinable = (lesson: JoinLesson, ctx: JoinContext): boolean =>
  stillOpen(lesson, ctx) && ctx.origin !== '';

/** Where a lesson is held: the academy default and our web origin. */
interface RoomContext {
  academy: AcademyMeetingSwitches;
  origin: string;
}

type RoomLesson = Pick<JoinLesson, 'id' | 'meeting_link' | 'meeting_mode' | 'package'>;

/** Its teacher's mode, else the academy default of this lesson, holds it in our classroom. */
const onPlatform = (lesson: RoomLesson, academy: AcademyMeetingSwitches): boolean =>
  usesPlatform(meetingModeOf(lesson.meeting_mode), lessonAcademyDefault(lesson.package, academy));

/**
 * Where a lesson is held: our classroom when it is on the platform, else its stored link, else our
 * classroom.
 */
export function heldIn(lesson: RoomLesson, academy: AcademyMeetingSwitches): TeacherJoinTarget {
  const url = onPlatform(lesson, academy) ? null : storedLink(lesson.meeting_link);
  return url
    ? { where: 'external', lesson_id: lesson.id, url }
    : { where: 'classroom', lesson_id: lesson.id, url: null };
}

/**
 * The lesson's own room as a web address, as the teacher's messages and GET /join name it: heldIn's
 * link, else our classroom page. A platform lesson names our classroom alone.
 */
export function lessonRoom(lesson: RoomLesson, ctx: RoomContext): string {
  return heldIn(lesson, ctx.academy).url ?? `${ctx.origin}/classroom/${lesson.id}`;
}

/**
 * The usable stored link teacher_lesson_v4's Meet button opens: a static lesson's only. A platform
 * lesson has none, so its messages never carry the Meet link (null: the producers keep v3).
 */
export function meetLink(lesson: RoomLesson, academy: AcademyMeetingSwitches): string | null {
  return heldIn(lesson, academy).url;
}

/**
 * GET /join/:token's answer: the lesson's own room (lessonRoom). null: no lesson, another
 * teacher's, cancelled or moved, long over, or no web origin configured.
 */
export function joinTarget(lesson: JoinLesson | null, ctx: JoinContext): string | null {
  return lesson && joinable(lesson, ctx) ? lessonRoom(lesson, ctx) : null;
}

/**
 * GET /meet/:token's answer, as read now: a static lesson's stored link only (never another host);
 * a platform lesson's classroom (joinTarget), never Meet, even if a v4 message from before its
 * teacher moved to the platform still carries the token. null when the lesson is not open to the
 * token's teacher, or a static one has no usable link.
 */
export function meetTarget(lesson: JoinLesson | null, ctx: JoinContext): string | null {
  if (!lesson || !stillOpen(lesson, ctx)) return null;
  return onPlatform(lesson, ctx.academy)
    ? joinTarget(lesson, ctx)
    : storedLink(lesson.meeting_link);
}

/** The staff app's answer (teacherJoinRoutes.target): heldIn, refused as joinTarget refuses. */
export function teacherTarget(
  lesson: JoinLesson | null,
  ctx: JoinContext,
): TeacherJoinTarget | null {
  return lesson && joinable(lesson, ctx) ? heldIn(lesson, ctx.academy) : null;
}
