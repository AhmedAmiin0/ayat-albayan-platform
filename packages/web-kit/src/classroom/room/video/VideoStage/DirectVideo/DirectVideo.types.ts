import type { VideoPlayerPort } from '@ab/client-core/video';
import type { PlayerEvents } from '@ab/client-core/video';

export interface DirectVideoProps {
  /** An https link the room's schema accepted. */
  url: string;
  /** The player's own controls: only for whoever may control the video. */
  controls: boolean;
  events: PlayerEvents;
  onPlayer: (player: VideoPlayerPort | null) => void;
  onFailed: () => void;
}
