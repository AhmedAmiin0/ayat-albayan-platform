import type { PlayerEvents, VideoPlayerPort } from '@ab/client-core/video';

export interface DirectPlayerProps {
  /** An https link the room's schema accepted. */
  url: string;
  /** The native controls: only for whoever may control the video. */
  controls: boolean;
  events: PlayerEvents;
  onPlayer: (player: VideoPlayerPort | null) => void;
  onFailed: () => void;
}
