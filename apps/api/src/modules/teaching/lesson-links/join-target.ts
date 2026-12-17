import type { LessonStatus } from '@ab/catalog';
import { meetingModeOf, usesPlatform } from '@ab/schedule';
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
}

interface JoinContext {
  /** The token's teacher: the lesson must still be theirs. */
  teacherId: string;
  /** settings.meeting_link_auto: the default of a teacher whose meeting_mode is null. */
  auto: boolean;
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
  auto: boolean;
  origin: string;
}

type RoomLesson = Pick<JoinLesson, 'id' | 'meeting_link' | 'meeting_mode'>;

/**
 * Where a lesson is held: our classroom when its teacher's mode (else the academy default `auto`)
 * holds it on the platform, else its stored link, else our classroom.
 */
export function heldIn(lesson: RoomLesson, auto: boolean): TeacherJoinTarget {
  const platform = usesPlatform(meetingModeOf(lesson.meeting_mode), auto);
  const url = platform ? null : storedLink(lesson.meeting_link);
  return url
    ? { where: 'external', lesson_id: lesson.id, url }
    : { where: 'classroom', lesson_id: lesson.id, url: null };
}

/**
 * The lesson's own room as a web address, as the teacher's messages and GET /join name it: heldIn's
 * link, else our classroom page. A platform lesson names our classroom alone.
 */
export function lessonRoom(lesson: RoomLesson, ctx: RoomContext): string {
  return heldIn(lesson, ctx.auto).url ?? `${ctx.origin}/classroom/${lesson.id}`;
}

/**
 * The usable stored link teacher_lesson_v4's Meet button opens: a static lesson's only. A platform
 * lesson has none, so its messages never carry the Meet link (null: the producers keep v3).
 */
export function meetLink(lesson: RoomLesson, auto: boolean): string | null {
  return heldIn(lesson, auto).url;
}

/**
 * GET /join/:token's answer: the lesson's own room (lessonRoom). null: no lesson, another
 * teacher's, cancelled or moved, long over, or no web origin configured.
 */
export function joinTarget(lesson: JoinLesson | null, ctx: JoinContext): string | null {
  return lesson && joinable(lesson, ctx) ? lessonRoom(lesson, ctx) : null;
}

/**
 * GET /meet/:token's answer: only the lesson's stored link as read now (never another host, never
 * our classroom); null when there is none or the lesson is not open to the token's teacher.
 */
export function meetTarget(
  lesson: JoinLesson | null,
  ctx: Pick<JoinContext, 'teacherId' | 'now'>,
): string | null {
  return lesson && stillOpen(lesson, ctx) ? storedLink(lesson.meeting_link) : null;
}

/** The staff app's answer (teacherJoinRoutes.target): heldIn, refused as joinTarget refuses. */
export function teacherTarget(
  lesson: JoinLesson | null,
  ctx: JoinContext,
): TeacherJoinTarget | null {
  return lesson && joinable(lesson, ctx) ? heldIn(lesson, ctx.auto) : null;
}
