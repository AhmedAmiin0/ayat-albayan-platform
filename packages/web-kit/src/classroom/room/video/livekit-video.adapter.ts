import { videoRoomOver, type VideoRoomPort } from '@ab/client-core/video';
import { VIDEO_TOPIC } from '@ab/shared/video';
import { livekitTransport } from '@ab/web-kit/classroom/room/mushaf/livekit-mushaf.adapter';
import type { DataRoom } from '@ab/web-kit/classroom/room/mushaf/room/room-mushaf.types';

/** The watch-together video on the LiveKit data channel (topic `video`, reliable). */
export function livekitVideoPort(room: DataRoom): VideoRoomPort {
  return videoRoomOver(livekitTransport(room, VIDEO_TOPIC));
}
