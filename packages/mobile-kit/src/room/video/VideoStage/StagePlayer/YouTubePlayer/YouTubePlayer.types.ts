import type { PlayerEvents, VideoPlayerPort } from '@ab/client-core/video';

export interface YouTubePlayerProps {
  /** An id the room's schema accepted. */
  id: string;
  events: PlayerEvents;
  onPlayer: (player: VideoPlayerPort | null) => void;
  onFailed: () => void;
}
