import { mushafRoomOver, type MushafRoomPort } from '@ab/client-core/mushaf';
import { MUSHAF_TOPIC } from '@ab/shared/mushaf';
import type { RoomData } from '../../model/room-data.types';

/**
 * The shared page on the phone room's LiveKit data channel (topic `mushaf`, reliable). The
 * sender of each packet is the LiveKit participant with the role from its token, never the payload.
 */
export function nativeMushafPort(room: RoomData): MushafRoomPort {
  return mushafRoomOver({
    send: (bytes, to) => room.sendData(bytes, { topic: MUSHAF_TOPIC, ...(to && { to }) }),
    listen: (listener) => room.onData(listener),
    presence: (listener) => {
      room.participants().forEach((who) => listener({ t: 'here', who }));
      return room.onPeers(listener);
    },
  });
}
