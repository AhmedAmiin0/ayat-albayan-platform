import type { JoinRole } from '@ab/schedule';
import type { VideoMessage, VideoSource } from '@ab/shared/video';

/** Who sent a message: the LiveKit identity and the role from the token, never the payload. */
export interface VideoSender {
  identity: string;
  role: JoinRole | null;
}

/** One message as a receiver hears it, with its local clock reading in ms. */
export interface VideoInput {
  msg: VideoMessage;
  from: VideoSender;
  now: number;
}

/**
 * The room's video for one viewer. `pos` was the position at the local clock reading `at`; while
 * `on` it runs on from there (positionAt).
 */
export interface VideoState {
  source: VideoSource | null;
  on: boolean;
  pos: number;
  at: number;
  /** The identity of whoever opened it (it leads the ticks); null once they left. */
  owner: string | null;
  /** The opener is a leader: turning the student permission off leaves it playing. */
  ownerLeads: boolean;
  /** The leader lets the family side play a video. */
  studentPerm: boolean;
}
