import { mushafRoomOver, type MushafRoomPort } from '@ab/client-core/mushaf';
import { MUSHAF_TOPIC } from '@ab/shared/mushaf';
import type { RoomController } from '@ab/web-kit/classroom/room/livekit/use-room';

type DataRoom = Pick<RoomController, 'sendData' | 'onData' | 'participants' | 'onPresence'>;

/**
 * The shared page on the LiveKit data channel (topic `mushaf`, reliable). The sender of each
 * packet is the LiveKit participant with the role from its token metadata, never the payload.
 */
export function livekitMushafPort(room: DataRoom): MushafRoomPort {
  return mushafRoomOver({
    send: (bytes, to) => room.sendData(bytes, { topic: MUSHAF_TOPIC, ...(to && { to }) }),
    listen: (listener) => room.onData(listener),
    presence: (listener) => {
      room.participants().forEach((who) => listener({ t: 'here', who }));
      return room.onPresence(listener);
    },
  });
}
