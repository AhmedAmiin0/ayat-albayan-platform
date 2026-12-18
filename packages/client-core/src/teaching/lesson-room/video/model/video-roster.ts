import type { JoinRole } from '@ab/schedule';
import type { VideoSender } from './video.types';

const FIRST: readonly (JoinRole | null)[] = ['teacher', 'admin'];
const rankOf = (who: VideoSender): number => {
  const at = FIRST.indexOf(who.role);
  return at < 0 ? FIRST.length : at;
};

const byAnswerOrder = (a: VideoSender, b: VideoSender): number =>
  rankOf(a) - rankOf(b) || a.identity.localeCompare(b.identity);

// A guardian's token cannot publish data, so it can neither answer nor tick.
const canSend = (who: VideoSender): boolean => who.role !== 'guardian';

/**
 * The one participant who answers `asker` and keeps the room in time: the video's opener while
 * present, else the teacher, an admin, then anyone by identity. Null when nobody else can.
 */
export function videoAnswererOf(
  room: readonly VideoSender[],
  ask: { asker: string; owner: string | null },
): string | null {
  const others = room.filter((who) => who.identity !== ask.asker && canSend(who));
  const owner = others.find((who) => who.identity === ask.owner);
  return owner?.identity ?? others.toSorted(byAnswerOrder)[0]?.identity ?? null;
}
