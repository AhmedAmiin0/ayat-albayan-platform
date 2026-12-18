import type { VideoPlayerPort } from '@ab/client-core/video';
import type { PlayerEvents } from '@ab/client-core/video';

export interface YouTubeFrameProps {
  /** A YouTube id the room parsed; the src is built from it, never from the pasted text. */
  id: string;
  events: PlayerEvents;
  onPlayer: (player: VideoPlayerPort | null) => void;
  onFailed: () => void;
}
