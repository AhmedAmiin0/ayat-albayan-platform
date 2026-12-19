import type { PlayerEvents, VideoPlayerPort } from '@ab/client-core/video';
import type { VideoSource } from '@ab/shared/video';

export interface StagePlayerProps {
  source: VideoSource;
  /** The native controls of a direct video: only for whoever may control it. */
  controls: boolean;
  events: PlayerEvents;
  onPlayer: (player: VideoPlayerPort | null) => void;
  onFailed: () => void;
}
