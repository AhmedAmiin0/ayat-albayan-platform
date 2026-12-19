import { useState } from 'react';
import { useRoomVideo } from './use-room-video';
import type { VideoShare, VideoStore } from './video-store.types';

/**
 * «Video by link» on any platform: shown to whoever may open one while the switch is on, with the
 * paste box open or closed.
 */
export function useVideoShare(room: { video: VideoStore; enabled: boolean }): VideoShare {
  const view = useRoomVideo(room.video);
  const [asking, setAsking] = useState(false);
  return {
    shown: room.enabled && view.canOpen,
    on: view.source !== null,
    asking,
    ask: () => setAsking(true),
    close: () => setAsking(false),
    open: view.open,
  };
}
