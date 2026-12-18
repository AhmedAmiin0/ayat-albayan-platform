import type { VideoStore } from '@ab/client-core/video';
import type { RoomJoinResult } from '@ab/schedule';
import type { RoomController } from '@ab/web-kit/classroom/room/livekit/use-room';

/** What the page that opened the room says about the watch-together video. */
export interface VideoRoomOptions {
  /** settings.classroom_video_enabled: off hides the video entry everywhere. */
  enabled: boolean;
}

/** The room's video for this viewer. */
export interface RoomVideo {
  video: VideoStore;
  /** A video is on and this viewer is known in the room: the stage shows it. */
  open: boolean;
  /** The switch on, our own classroom (not a Meet lesson), and this viewer is in the room. */
  enabled: boolean;
}

export interface RoomVideoInput {
  room: RoomController;
  join: Pick<RoomJoinResult, 'role' | 'meet'>;
  options: VideoRoomOptions;
}
