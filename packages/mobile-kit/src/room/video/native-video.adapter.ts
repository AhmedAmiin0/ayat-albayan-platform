import { videoRoomOver, type VideoRoomPort } from '@ab/client-core/video';
import { VIDEO_TOPIC } from '@ab/shared/video';
import type { RoomData } from '../model/room-data.types';
import { nativeTransport } from '../mushaf/native';

/** The watch-together video on the phone room's data channel (topic `video`, reliable). */
export function nativeVideoPort(room: RoomData): VideoRoomPort {
  return videoRoomOver(nativeTransport(room, VIDEO_TOPIC));
}
