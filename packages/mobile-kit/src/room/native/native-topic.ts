import type { MushafTransport } from '@ab/client-core/mushaf';
import type { RoomData } from '../model/room-data.types';

/**
 * One reliable data topic of the phone room as a bytes transport. The sender of each packet is
 * the LiveKit participant with the role from its token, never the payload.
 */
export function nativeTopic(room: RoomData, topic: string): MushafTransport {
  return {
    send: (bytes, to) => room.sendData(bytes, { topic, ...(to && { to }) }),
    listen: (listener) => room.onData(listener),
    presence: (listener) => {
      room.participants().forEach((who) => listener({ t: 'here', who }));
      return room.onPeers(listener);
    },
  };
}
