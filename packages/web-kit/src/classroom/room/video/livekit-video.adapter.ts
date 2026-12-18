import { videoRoomOver, type VideoRoomPort } from '@ab/client-core/video';
import { VIDEO_TOPIC } from '@ab/shared/video';
import { livekitTopic, type DataRoom } from '@ab/web-kit/classroom/room/livekit/livekit-topic';

/** The watch-together video on the LiveKit data channel (topic `video`, reliable). */
export function livekitVideoPort(room: DataRoom): VideoRoomPort {
  return videoRoomOver(livekitTopic(room, VIDEO_TOPIC));
}
