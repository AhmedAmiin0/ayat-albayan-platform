import { canSkip, type TestFlags } from '@ab/shared';
import {
  DEFAULT_JOIN_WINDOW,
  isClosedLesson,
  joinWindow,
  lessonWindow,
  reopenUntil,
  roomClosesAt,
  roomEnded,
  type JoinWindowConfig,
  type WindowLesson,
} from '@ab/schedule';
import { HttpException, HttpStatus } from '@nestjs/common';
import { pastEnd, studentMayRejoin, teacherMayRejoin } from '@/modules/teaching/classroom/live/max-duration/kept-rooms';
import type { KeepAt, RejoinAt, RoomLesson } from '@/modules/teaching/classroom/live/max-duration/kept-rooms.types';

/** What the gates read of a lesson: its window, the room_ended_at stamp and (a lesson's) status. */
type GateLesson = WindowLesson & { room_ended_at?: string | null; status?: string };
interface Reopener { may_reopen?: boolean }

const gone = (code: string, extra: object = {}): HttpException =>
  new HttpException({ code, message: code, ...extra }, HttpStatus.GONE);

/**
 * 410 lesson_ended: the teacher or an admin ended it for everyone (lessons.room_ended_at). The body
 * says until when it may reopen and, for a staff join, whether this joiner may reopen it.
 */
export function assertNotEnded(lesson: GateLesson, now = new Date(), who: Reopener = {}): void {
  if (!roomEnded(lesson)) return;
  // A meeting's times carry no status: it never reopens.
  const held = lesson.status !== undefined && !isClosedLesson(lesson.status);
  const reopen_until = reopenUntil({ ends_at: lesson.ends_at, held }, now);
  throw gone('lesson_ended', { reopen_until, server_now: now.toISOString(), ...who });
}

/** 410 join_closed: the lesson was cancelled or moved to another row: it has no room any more. */
export function assertLessonHeld(lesson: { status: string }): void {
  if (isClosedLesson(lesson.status)) throw gone('join_closed');
}

/**
 * 410 lesson_ended once ended for everyone; 403 join_not_open_yet (with opens_at) before the window
 * (room_opened_at counts), 410 join_closed after it.
 */
export function assertWindowOpen(
  lesson: GateLesson,
  now: Date,
  win: JoinWindowConfig = DEFAULT_JOIN_WINDOW,
): void {
  assertNotEnded(lesson, now);
  const w = joinWindow(lesson, now, win);
  if (w.state === 'early') {
    throw new HttpException({ code: 'join_not_open_yet', message: 'join_not_open_yet', opens_at: w.opens_at }, HttpStatus.FORBIDDEN);
  }
  if (w.state === 'closed') throw gone('join_closed');
}

type WindowCheck = typeof assertWindowOpen;
/** Skips the window only: a lesson ended for everyone stays closed to a test login too. */
const windowSkipped: WindowCheck = (lesson, now) => assertNotEnded(lesson, now);

/**
 * The window check for these flags (docs/56): no window only when a test login joins a lesson of
 * test students (canSkip('join_window'), the double condition); anyone else gets assertWindowOpen.
 */
export const windowCheckFor = (flags: TestFlags): WindowCheck =>
  canSkip('join_window', flags) ? windowSkipped : assertWindowOpen;

/**
 * 403 outside_lesson_window (docs/72 Part 7 item 3): a teacher and a student reach each other only
 * from 15 minutes before the start to the end (after it, see assertTeacherWindow); the edges come
 * back for the button's message.
 */
function assertInLessonWindow(lesson: GateLesson, now: Date): void {
  const w = lessonWindow(lesson, now);
  if (w.state === 'open') return;
  const code = 'outside_lesson_window';
  const refusal = { code, message: code, opens_at: w.opens_at, closes_at: w.closes_at };
  throw new HttpException(refusal, HttpStatus.FORBIDDEN);
}

type LessonCheck = (lesson: GateLesson, now: Date) => void;
const lessonChecked: LessonCheck = (lesson, now) => {
  assertNotEnded(lesson, now);
  assertInLessonWindow(lesson, now);
};

/** The lesson window for these flags: a test login on a test lesson skips it (docs/56). */
export const lessonWindowCheckFor = (flags: TestFlags): LessonCheck =>
  canSkip('join_window', flags) ? assertNotEnded : lessonChecked;

type MayRejoin = (room: RoomLesson, at: RejoinAt) => boolean;

/**
 * A join's lesson, clock, classroom window and joiner (only someone who reached the room before may
 * come back), and who reads its room (RoomAdmission).
 */
interface Rejoin extends RejoinAt {
  lesson: GateLesson & { id: string };
  rooms: { roomLessons(ids: readonly string[]): Promise<RoomLesson[]> };
  /** The login's (docs/56); a link has no login, so it is never a test login's. */
  flags?: TestFlags;
}

const NO_LOGIN: TestFlags = { userIsTest: false, studentIsTest: false };

/** The room is read only after the end, so a join inside the lesson window costs no extra read. */
const backInRoom = async (may: MayRejoin, r: Rejoin): Promise<boolean> =>
  pastEnd(r.lesson, r) && (await r.rooms.roomLessons([r.lesson.id])).some((l) => may(l, r));

/**
 * lessonWindowCheckFor, except after the end while the other side keeps the room, up to the
 * classroom window close (kept-rooms.ts): a connection that dropped after the end can come back.
 */
const lessonWindowOrBack =
  (may: MayRejoin) =>
  async (r: Rejoin): Promise<void> => {
    if (await backInRoom(may, r)) return;
    lessonWindowCheckFor(r.flags ?? NO_LOGIN)(r.lesson, r.now);
  };

/** The lesson's teacher: after the end, back while a student is inside. */
export const assertTeacherWindow = lessonWindowOrBack(teacherMayRejoin);

/** The lesson's student side (a link of its student, a guardian): back while the teacher is in. */
export const assertStudentWindow = lessonWindowOrBack(studentMayRejoin);

/**
 * assertStudentWindow's rejoin as an answer, for a page that offers the way in before the join. A
 * failed presence read answers no: the page shows the lesson ended rather than failing.
 */
export const studentBack = (r: Rejoin): Promise<boolean> =>
  backInRoom(studentMayRejoin, r).catch(() => false);

/** 503 classroom_not_configured: LIVEKIT_* are not set on this server. */
export const notConfigured = (): HttpException =>
  new HttpException({ code: 'classroom_not_configured', message: 'classroom_not_configured' }, HttpStatus.SERVICE_UNAVAILABLE);

const MS = 1000;

/**
 * A token taken after the end connects only until the classroom window closes, never for the
 * default four hours; inside the lesson window the lifetime stays as it was.
 */
export const rejoinLife = (lesson: { ends_at: string }, at: KeepAt): { ttlSeconds?: number } => {
  const closes = Date.parse(roomClosesAt(lesson, at.win));
  const left = Math.floor((closes - at.now.getTime()) / MS);
  return pastEnd(lesson, at) ? { ttlSeconds: left } : {};
};
