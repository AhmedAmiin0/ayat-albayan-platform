import { isLeader } from './mushaf-permissions';
import type { MushafSender } from './mushaf.types';

const isTeacher = (who: MushafSender): boolean => who.role === 'teacher';

/** The teacher before an admin, then by identity: every leader sorts the room the same way. */
const byAnswerOrder = (a: MushafSender, b: MushafSender): number =>
  Number(isTeacher(b)) - Number(isTeacher(a)) || a.identity.localeCompare(b.identity);

/**
 * The one leader who answers `asker` (its sync-request or its arrival), so a room with two
 * leaders sends one sync, not two: the teacher when present, else the lowest-identity leader.
 * Null when no other leader is in the room. `leads`: whom the shared page counts as leaders.
 */
export function answererOf(
  room: readonly MushafSender[],
  asker: string,
  leads: (role: MushafSender['role']) => boolean = isLeader,
): string | null {
  const leaders = room.filter((who) => leads(who.role) && who.identity !== asker);
  return leaders.sort(byAnswerOrder)[0]?.identity ?? null;
}
