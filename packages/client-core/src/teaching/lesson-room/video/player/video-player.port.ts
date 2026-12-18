import type { VideoSource } from '@ab/shared/video';
import type { RoomVideoView } from '../store/video-store.types';
/**
 * One platform player (the YouTube IFrame API, a <video> element, expo-video) as the room drives
 * it. Only its adapter touches the SDK.
 */
export interface VideoPlayerPort {
  /** Resolves false when the platform refused to start (autoplay with sound blocked). */
  readonly play: () => Promise<boolean>;
  readonly pause: () => void;
  readonly seek: (seconds: number) => void;
  readonly position: () => number;
  readonly playing: () => boolean;
}

/** What a player's own controls report: the viewer played, paused or jumped, at this second. */
export interface PlayerEvents {
  onPlay: (pos: number) => void;
  onPause: (pos: number) => void;
  onSeek: (pos: number) => void;
}

export interface PlayerFollow {
  /** The platform would not start with sound: the viewer taps once. */
  blocked: boolean;
  tap: () => void;
  /** A controller's own controls move the room; anyone else's snap back to it. */
  events: PlayerEvents;
}

/** A video stage's logic (useVideoControls). */
export interface VideoControls {
  view: RoomVideoView;
  source: VideoSource | null;
  follow: PlayerFollow;
  onPlayer: (player: VideoPlayerPort | null) => void;
  toggle: () => void;
  stop: () => void;
  /** This video could not play here (a dead link, an embed its owner blocked). */
  failed: boolean;
  onFailed: () => void;
}
