import { channelOver } from '../../mushaf/room';
import { VIDEO_CODEC } from './video-codec';
import type { VideoRoomPort, VideoTransport } from './video-room.port';

/** The video port over a bytes transport: the one codec path every platform adapter shares. */
export const videoRoomOver = (transport: VideoTransport): VideoRoomPort =>
  channelOver(transport, VIDEO_CODEC);
