import type { IconName } from '@ab/web-kit/components/ui/display/icon';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { AppSide as RoomVariant } from '@ab/catalog';
import type { RoomStatus } from '@ab/web-kit/classroom/room/components/room-types';
import { endedInfoOf, stillReopenable } from '@ab/client-core';
import { lessonIdOfRoom, reopenLesson } from '@ab/web-kit/classroom/api/moderation-api';
import type { EndedRoom } from '@ab/web-kit/classroom/closing/RoomClosing/RoomClosing.types';

/**
 * left and moved may rejoin; closed checks on rejoin; final is 410 lesson_ended; failed never
 * connected.
 */
export type ClosingKind =
  | 'left'
  | 'moved'
  | 'closed'
  | 'final'
  | 'removed'
  | 'duplicate'
  | 'expired'
  | 'failed';

export interface ClosingSpec {
  icon: IconName;
  title: string;
  body: string | null;
  /** Rejoining makes sense (the page passed a rejoin). */
  rejoin: boolean;
  /** Who is in the room now (the page's presence line). */
  presence: boolean;
}

export const CLOSINGS: Readonly<Record<ClosingKind, ClosingSpec>> = {
  left: { icon: 'logout', title: t.classroom.ended, body: t.mobileRoom.left.body, rejoin: true, presence: true },
  // Only when the page could not follow it by itself (MovedRoom).
  moved: { icon: 'arrows-up-down', ...t.roomFlow.moved, rejoin: true, presence: false },
  closed: { icon: 'check', title: t.classroom.closedHint, body: null, rejoin: true, presence: false },
  final: { icon: 'check', title: t.classroom.closedHint, body: t.roomFlow.ended.body, rejoin: false, presence: false },
  removed: { icon: 'x', title: t.classroom.error.removed_from_room, body: null, rejoin: false, presence: false },
  duplicate: { icon: 'x', title: t.classroom.error.duplicate, body: null, rejoin: false, presence: false },
  expired: { icon: 'clock', title: t.classroom.error.pass_invalid, body: null, rejoin: true, presence: false },
  failed: { icon: 'x', title: t.classroom.error.connect_failed, body: null, rejoin: true, presence: false },
};

/** Staff keep plain left screens with rejoin, never the family's still-running line. */
const STAFF_LEFT: ClosingSpec = { ...CLOSINGS.left, body: null, presence: false };
const BY_VARIANT: Readonly<Record<RoomVariant, Partial<Record<ClosingKind, ClosingSpec>>>> = {
  staff: { left: STAFF_LEFT, closed: STAFF_LEFT },
  family: {},
};

/** The closing screen's look and words for this room's variant. */
export const closingSpec = (kind: ClosingKind, variant: RoomVariant): ClosingSpec =>
  BY_VARIANT[variant][kind] ?? CLOSINGS[kind];

const BY_STATUS: Readonly<Partial<Record<RoomStatus, ClosingKind>>> = {
  ended: 'left',
  moved: 'moved',
  closed: 'closed',
  duplicate: 'duplicate',
  expired: 'expired',
  removed: 'removed',
};

export interface ClosingInput {
  status: RoomStatus;
  failure: string | null;
  /** The page's rejoin was refused with 410 lesson_ended. */
  endedForAll: boolean;
}

/** The closing screen to show, or null while the call goes on. The page's final word wins. */
export function closingOf({ status, failure, endedForAll }: ClosingInput): ClosingKind | null {
  if (endedForAll) return 'final';
  return failure === null ? (BY_STATUS[status] ?? null) : 'failed';
}

/** The family's ended screen: its lesson's reopen window; reopening is the staff's. */
export const endedRoomOf = (room: string, reopenUntil: string | null | undefined): EndedRoom => ({
  reopenUntil: reopenUntil ?? null,
  lessonId: lessonIdOfRoom(room),
  reopen: null,
});

/**
 * Staff: a 410 lesson_ended join opens the ended screen while the room may still reopen (after it
 * the page keeps its notice and retry); the reopen only for whom the server allows.
 */
export function staffEndedRoom(error: unknown, lessonId: string): EndedRoom | null {
  if (!stillReopenable(error)) return null;
  const { reopenUntil, mayReopen } = endedInfoOf(error);
  return { reopenUntil, lessonId, reopen: mayReopen ? () => reopenLesson(lessonId) : null };
}
