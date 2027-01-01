import type { BoardTransport } from '@ab/client-core/board';
import { BOARD_TOPIC } from '@ab/shared/board';
import type { RoomData } from '../../model/room-data.types';
import { nativeTransport } from '../../mushaf/native/livekit-mushaf.native.adapter';

/**
 * The whiteboard on the phone room's LiveKit data channel (topic `board`, reliable): the same
 * packets the web room sends, and who is in the room (the holder greets a newcomer). The sender
 * is the LiveKit participant, never the payload.
 */
export const nativeBoardTransport = (room: RoomData): BoardTransport =>
  nativeTransport(room, BOARD_TOPIC);
