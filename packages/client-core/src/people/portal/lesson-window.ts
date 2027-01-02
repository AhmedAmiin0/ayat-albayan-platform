import type { PortalJoinTarget, PortalLesson } from '@ab/shared';
import { isOpenLesson, type JoinState, type JoinWindow } from '@ab/schedule';

// The join window as the screen's own clock reads it (moved from the web's student link and portal
// card, docs/50 §7): the API sends the window's edges; the page decides between them every tick.

/** The window edges the API sent already count as open. */
export function windowStateAt(w: Pick<JoinWindow, 'opens_at' | 'closes_at'>, now: Date): JoinState {
  const t = now.getTime();
  if (t < Date.parse(w.opens_at)) return 'early';
  return t > Date.parse(w.closes_at) ? 'closed' : 'open';
}

/** True from the lesson's start until it ends. */
export const isLessonNow = (l: { starts_at: string; ends_at: string }, now: Date): boolean =>
  Date.parse(l.starts_at) <= now.getTime() && now.getTime() < Date.parse(l.ends_at);

/** Why a lesson card has no join button; null means the button shows. */
export type LessonWait = 'cancelled' | 'closed' | 'noWayIn' | 'opensAt';

interface Seen {
  state: JoinState;
  now: Date;
}
type WaitRule = readonly [(lesson: PortalLesson, seen: Seen) => boolean, LessonWait];

const isCancelled = (l: PortalLesson): boolean => l.status.startsWith('cancelled');
/** Another family's report closed it while it runs: the API then names a way in for this child. */
const comesBack = (l: PortalLesson, now: Date): boolean =>
  l.status === 'completed' && l.way_in !== 'none' && isLessonNow(l, now);
const isHeld = (l: PortalLesson, now: Date): boolean => isOpenLesson(l.status) || comesBack(l, now);
const isOver = (l: PortalLesson, { state, now }: Seen): boolean =>
  state === 'closed' || !isHeld(l, now);
const noWayKnown = (l: PortalLesson): boolean => l.way_in === 'none';
const isEarly = (_: PortalLesson, { state }: Seen): boolean => state === 'early';
// The API sends the external link only while the room is open: until the next read it may lack.
const linkMissing = (l: PortalLesson): boolean => l.way_in === 'external' && !l.meeting_url;

/** First match wins, in this order (the card's old waitText, now shared). */
const WAIT_RULES: readonly WaitRule[] = [
  [isCancelled, 'cancelled'],
  [isOver, 'closed'],
  [noWayKnown, 'noWayIn'],
  [isEarly, 'opensAt'],
  [linkMissing, 'noWayIn'],
];

export function lessonWait(lesson: PortalLesson, now: Date): LessonWait | null {
  const seen = { state: windowStateAt(lesson.window, now), now };
  return WAIT_RULES.find(([applies]) => applies(lesson, seen))?.[1] ?? null;
}

/** Still ahead for the family: not cancelled, open, and its window not closed yet. */
export const isAhead = (lesson: PortalLesson, now: Date): boolean =>
  !isCancelled(lesson) && !isOver(lesson, { state: windowStateAt(lesson.window, now), now });

/** The home card's lesson: the first one still ahead (the API sends them by start). */
export const nextLesson = (lessons: readonly PortalLesson[], now: Date): PortalLesson | null =>
  lessons.find((l) => isAhead(l, now)) ?? null;

/** The lessons' own beat (PORTAL_REFRESH_MS); not imported from portal-api, which imports this. */
const JOIN_TARGET_POLL_MS = 30_000;

/**
 * The join target's re-read: only an early window needs it to open by itself; an open one would
 * mint a new signed classroom link on every read and spend the family's join rate limit.
 */
export const untilOpen = (query: {
  state: { data?: Pick<PortalJoinTarget, 'state'> | undefined };
}): number | false => (query.state.data?.state === 'early' ? JOIN_TARGET_POLL_MS : false);
