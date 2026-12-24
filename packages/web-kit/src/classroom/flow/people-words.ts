import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { RoomSnapshot } from '@ab/web-kit/classroom/room/components/room-types';

export const peopleIn = (snap: RoomSnapshot): number =>
  snap.tiles.filter((x) => x.kind === 'camera').length;

/** Before one is connected oneself, nobody is known to be missing (WaitingStage says «joining»). */
export function peopleWords(snap: RoomSnapshot): string | null {
  const n = peopleIn(snap);
  if (n > 1) return t.classroom.participants.replace('{n}', String(n));
  return snap.status === 'connecting' ? null : t.classroom.waiting;
}
