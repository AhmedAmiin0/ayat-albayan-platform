import type { VideoStore } from '@ab/client-core/video';
import type { JoinRole } from '@ab/schedule';
import type { RoomData } from '../model/room-data.types';
import type { RoomSnapshot } from '../model/room-types';

/** What the app that opened the room says about the watch-together video. */
export interface VideoRoomOptions {
  /** settings.classroom_video_enabled: off hides the video entry. */
  enabled: boolean;
}

/** The room's video for this viewer. */
export interface RoomVideo {
  video: VideoStore;
  /** A video is on and this viewer is known in the room. */
  open: boolean;
  /** The switch on, our own classroom (not a Meet lesson), and this viewer is in the room. */
  enabled: boolean;
}

export interface RoomVideoInput {
  room: RoomData;
  snap: Pick<RoomSnapshot, 'status' | 'tiles'>;
  join: { role: JoinRole | null; meet: boolean };
  options: VideoRoomOptions;
}
