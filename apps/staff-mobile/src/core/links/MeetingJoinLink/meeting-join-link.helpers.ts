import { apiErrorCode, isNoAnswer, refusedByTheClock } from '@ab/client-core';
import { roomFailure } from '@ab/mobile-kit/room';
import type { LinkFailure } from '@/core/links/link-failure.types';
import type { RoomEntry } from '@/core/links/use-enter-room.types';
import type { ClosedRoom } from './MeetingJoinLink.types';

/** The room's clock alone keeps it closed: said in the app, which knows who asks. */
export function closedOf({ error, retry }: RoomEntry, tz: string): ClosedRoom | null {
  if (!refusedByTheClock(error)) return null;
  const text = roomFailure(error, { kind: 'meeting', tz });
  return apiErrorCode(error) === 'join_not_open_yet' ? { text, onRetry: retry } : { text };
}

/** Nobody answered, which says nothing about the link: it may be tried again. */
export const unansweredOf = ({ error, retry }: RoomEntry, url: string): LinkFailure | null =>
  error !== null && isNoAnswer(error) ? { url, reason: 'meetingNotOpened', onRetry: retry } : null;

/** The api itself will not let this reader in, whatever the hour. */
export const isRefused = (error: unknown): boolean =>
  error !== null && !isNoAnswer(error) && !refusedByTheClock(error);
