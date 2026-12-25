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

/** LiveKit keeps a room this long after its last leaver: a dropped call starts no new one. */
const GAP_MS = 20_000;

const latestFirst = (a: AgoraLeft, b: AgoraLeft): number =>
  Date.parse(b.left_at) - Date.parse(a.left_at);

/** From `at` back over the stays that reach it: when the room last stopped being empty. */
const occupiedSince = (at: number, stays: readonly AgoraLeft[]): number =>
  stays.toSorted(latestFirst).reduce((since, { left_at, seconds }) => {
    const left = Date.parse(left_at);
    return left + GAP_MS < since ? since : Math.min(since, left - seconds * 1000);
  }, at);

/** The rooms with someone inside, each as old as its unbroken occupation: Agora keeps no age. */
export function openRooms(joins: readonly AgoraJoined[], leaves: readonly AgoraLeft[]): LiveRoom[] {
  const firstIn = new Map<string, number>();
  for (const { room, at } of insideOf(joins, leaves)) {
    firstIn.set(room, Math.min(firstIn.get(room) ?? at, at));
  }
  return [...firstIn].map(([name, at]) => {
    const stays = leaves.filter(({ room }) => room === name);
    return { name, createdAt: new Date(occupiedSince(at, stays)) };
  });
}

/** Who is back seconds after a close of ours is in a new room, as after DeleteRoom on LiveKit. */
export const agedFrom = ({ name, createdAt }: LiveRoom, closedAt: string | null): LiveRoom => {
  const ages = [createdAt?.getTime() ?? 0, Date.parse(closedAt ?? '') || 0];
  return { name, createdAt: new Date(Math.max(...ages)) };
};
