import type { Props } from './CardRoomLine.types';
import { Ended } from './Ended';
import { Live } from './Live';

/**
 * What the card says about the room itself (board FamRoomWebJoin, FamRoomWebDoors): live, with a
 * slowly pulsing dot (the one loop: something is happening now), since when and who is inside; or
 * ended for everyone, with no way back in. Nothing while nobody has entered.
 */
export function CardRoomLine({ room, tz }: Props) {
  if (room.kind === 'live') return <Live live={room.live} />;
  return room.kind === 'ended' ? <Ended at={room.endedAt} tz={tz} /> : null;
}
