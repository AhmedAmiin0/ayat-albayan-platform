import { mushafRoomOver, type MushafRoomPort, type MushafTransport } from '@ab/client-core/mushaf';
import { MUSHAF_TOPIC } from '@ab/shared/mushaf';
import type { RoomData } from '../../model/room-data.types';

/**
 * Bytes on one topic of the phone room's LiveKit data channel (reliable). The sender of each
 * packet is the LiveKit participant with the role from its token, never the payload.
 */
export const nativeTransport = (room: RoomData, topic: string): MushafTransport => ({
  send: (bytes, to) => room.sendData(bytes, { topic, ...(to && { to }) }),
  listen: (listener) => room.onData(listener),
  presence: (listener) => {
    room.participants().forEach((who) => listener({ t: 'here', who }));
    return room.onPeers(listener);
  },
});

/** The shared page on topic `mushaf`. */
export const nativeMushafPort = (room: RoomData): MushafRoomPort =>
  mushafRoomOver(nativeTransport(room, MUSHAF_TOPIC));
