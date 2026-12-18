import { mushafRoomOver, type MushafRoomPort } from '@ab/client-core/mushaf';
import { MUSHAF_TOPIC } from '@ab/shared/mushaf';
import type { RoomData } from '../../model/room-data.types';
import { nativeTopic } from '../../native/native-topic';

/** The shared page on the phone room's LiveKit data channel (topic `mushaf`, reliable). */
export function nativeMushafPort(room: RoomData): MushafRoomPort {
  return mushafRoomOver(nativeTopic(room, MUSHAF_TOPIC));
}
