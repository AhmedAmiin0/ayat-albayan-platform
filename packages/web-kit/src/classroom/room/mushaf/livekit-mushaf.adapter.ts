import {
  mushafRoomOver,
  type MushafRoomPort,
  type MushafTransport,
} from '@ab/client-core/mushaf';
import { MUSHAF_TOPIC } from '@ab/shared/mushaf';
import type { DataRoom } from '@ab/web-kit/classroom/room/mushaf/room/room-mushaf.types';

/**
 * One shared page's topic on the LiveKit data channel (reliable). The sender of each packet is
 * the LiveKit participant with the role from its token metadata, never the payload.
 */
export function livekitTransport(room: DataRoom, topic: string): MushafTransport {
  return {
    send: (bytes, to) => room.sendData(bytes, { topic, ...(to && { to }) }),
    listen: (listener) => room.onData(listener),
    presence: (listener) => {
      room.participants().forEach((who) => listener({ t: 'here', who }));
      return room.onPresence(listener);
    },
  };
}

/** The shared mushaf page on topic `mushaf`. */
export const livekitMushafPort = (room: DataRoom): MushafRoomPort =>
  mushafRoomOver(livekitTransport(room, MUSHAF_TOPIC));
