import { ApiError, apiErrorCode } from '@ab/client-core';
import type { RoomStatus } from '@ab/web-kit/classroom/room/components/room-types';
import { inTime } from '@ab/web-kit/classroom/room/engine';

/** A lost network may never answer: the person must not wait for it to leave the room. */
const ASK_MS = 5000;

const TOO_MANY = 429;

const statusOf = (error: unknown): number => (error instanceof ApiError ? error.status : 0);

const BY_STATUS: ReadonlyMap<number, RoomStatus> = new Map([
  [409, 'moved'],
  [410, 'closed'],
]);

/** Why the api refused this seat; null when its answer says nothing about the room. */
export const verdictOf = (error: unknown): RoomStatus | null =>
  apiErrorCode(error) === 'removed_from_room'
    ? 'removed'
    : (BY_STATUS.get(statusOf(error)) ?? null);

/** The api answered and said no: asking again would get the same. */
export const isRefusal = (error: unknown): boolean =>
  statusOf(error) >= 400 && statusOf(error) < 500 && statusOf(error) !== TOO_MANY;

/** An expired pass gets no new token, but does not end a call whose token still holds. */
const verdictOnceOut = (error: unknown): RoomStatus | null =>
  apiErrorCode(error) === 'pass_invalid' ? 'expired' : verdictOf(error);

/** Asks a seat route only for its refusal; null when it has none, or does not answer. */
export const askVerdict = (ask: () => Promise<unknown>): Promise<RoomStatus | null> =>
  inTime(ask(), ASK_MS).then(() => null, verdictOnceOut);

/** Reasons that need no question: the seat itself was banned, or taken by another page. */
const BY_REASON: ReadonlyMap<string, RoomStatus> = new Map([
  ['UID_BANNED', 'removed'],
  ['UID_CONFLICT', 'duplicate'],
]);

/** Said when the api does not explain a drop: a closed channel, else a plain lost call. */
const unexplained = (reason: string | undefined): RoomStatus =>
  reason === 'CHANNEL_BANNED' ? 'closed' : 'ended';

/**
 * What a dropped call means. A channel is closed both when a room ends and when it moves, and a
 * page that was offline then hears neither, so the api is asked.
 */
export async function endOf(
  reason: string | undefined,
  ask: () => Promise<unknown>,
): Promise<RoomStatus> {
  return BY_REASON.get(reason ?? '') ?? (await askVerdict(ask)) ?? unexplained(reason);
}
