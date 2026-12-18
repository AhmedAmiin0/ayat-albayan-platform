import {
  canJoinNow,
  isClosedLesson,
  roomEnded,
  type JoinWindowConfig,
  type WindowLesson,
} from '@ab/schedule';

// docs/74 «PDF to pages»: when a lesson's room may read its book pages, and which pages. Pure.

interface RoomCheck {
  lesson: WindowLesson & { status: string; room_ended_at?: string | null };
  now: Date;
  win: JoinWindowConfig;
}

/** The classroom join window (server time), not ended for everyone, and the lesson still held. */
export const roomOpen = ({ lesson, now, win }: RoomCheck): boolean =>
  canJoinNow(lesson, now, win) && !roomEnded(lesson) && !isClosedLesson(lesson.status);

/** from..to cut at the last page; null when it starts past it. */
export function pageRange(range: { from: number; to: number }, pageCount: number): number[] | null {
  const last = Math.min(range.to, pageCount);
  const count = last - range.from + 1;
  return count > 0 ? Array.from({ length: count }, (_, i) => range.from + i) : null;
}
