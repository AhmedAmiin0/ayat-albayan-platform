import type { BoardTransport } from '@ab/client-core/board';
import { BOARD_TOPIC } from '@ab/shared/board';
import type { RoomData } from '../../model/room-data.types';

/**
 * The whiteboard on the phone room's LiveKit data channel (topic `board`, reliable): the same
 * packets the web room sends. The sender is the LiveKit participant, never the payload.
 */
export function nativeBoardTransport(room: RoomData): BoardTransport {
  return {
    send: (bytes, to) => room.sendData(bytes, { topic: BOARD_TOPIC, ...(to && { to }) }),
    listen: (listener) => room.onData(listener),
  };
}
