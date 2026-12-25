import { deviceNowMs } from '@ab/client-core';
import type { MediaChoice } from '@ab/web-kit/classroom/room/components/room-types';

/** A join this long after the move is the person's own, with a choice of its own. */
const CARRIED_FOR_MS = 60_000;

/** Outside React: the new join mounts the whole room again. */
let carried: { room: string; media: MediaChoice; at: number } | null = null;

const holds = (room: string): boolean =>
  carried?.room === room && deviceNowMs() - carried.at <= CARRIED_FOR_MS;

export function carryMedia(room: string, media: MediaChoice): void {
  carried = { room, media, at: deviceNowMs() };
}

export function dropCarriedMedia(): void {
  carried = null;
}

/** What the person had on when this room moved to another engine; null for any other join. */
export const carriedMediaOf = (room: string): MediaChoice | null =>
  holds(room) ? (carried?.media ?? null) : null;
