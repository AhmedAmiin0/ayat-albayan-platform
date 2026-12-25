import type { LiveRoom } from '@/modules/teaching/classroom/engines/room-control.port';
import type { AgoraJoined, AgoraLeft } from './agora-list.types';

const DAY_MS = 24 * 60 * 60_000;

/** Longer than any lesson, meeting or token: an older join has surely ended. */
export const sinceOf = (now: Date): string => new Date(now.getTime() - DAY_MS).toISOString();

/** The later of two instants a map holds. */
const keepLatest = (
  latest: Map<number, number>,
  { uid, left_at }: AgoraLeft,
): Map<number, number> => latest.set(uid, Math.max(latest.get(uid) ?? 0, Date.parse(left_at)));

/** Everyone still inside: joined, and no leave since. */
function insideOf(joins: readonly AgoraJoined[], leaves: readonly AgoraLeft[]) {
  const lastLeave = leaves.reduce(keepLatest, new Map<number, number>());
  return joins
    .map(({ uid, room, joined_at }) => ({ uid, room, at: Date.parse(joined_at ?? '') }))
    .filter(({ uid, at }) => at > (lastLeave.get(uid) ?? 0));
}

/** The rooms with someone inside, each as old as its oldest person: Agora keeps no room age. */
export function openRooms(joins: readonly AgoraJoined[], leaves: readonly AgoraLeft[]): LiveRoom[] {
  const since = new Map<string, number>();
  for (const { room, at } of insideOf(joins, leaves)) {
    since.set(room, Math.min(since.get(room) ?? at, at));
  }
  return [...since].map(([name, at]) => ({ name, createdAt: new Date(at) }));
}
