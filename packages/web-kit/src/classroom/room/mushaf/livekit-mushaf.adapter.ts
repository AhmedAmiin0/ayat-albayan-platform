import { mushafRoomOver, type MushafRoomPort } from '@ab/client-core/mushaf';
import { MUSHAF_TOPIC } from '@ab/shared/mushaf';
import { livekitTopic, type DataRoom } from '@ab/web-kit/classroom/room/livekit/livekit-topic';

/** The shared page on the LiveKit data channel (topic `mushaf`, reliable). */
export function livekitMushafPort(room: DataRoom): MushafRoomPort {
  return mushafRoomOver(livekitTopic(room, MUSHAF_TOPIC));
}
