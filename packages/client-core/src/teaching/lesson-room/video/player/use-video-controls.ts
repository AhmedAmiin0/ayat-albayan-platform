import { useState } from 'react';
import { useRoomVideo } from '../store/use-room-video';
import type { VideoStore } from '../store/video-store.types';
import { usePlayerFollow } from './use-player-follow';
import type { VideoPlayerPort } from './video-player.port';

/**
 * A video stage's logic on any platform: the room's video, the local player kept on its second,
 * and play/pause from wherever the player really is.
 */
export function useVideoControls(video: VideoStore) {
  const view = useRoomVideo(video);
  const [player, setPlayer] = useState<VideoPlayerPort | null>(null);
  const follow = usePlayerFollow(video, player);
  const toggle = () => {
    const pos = video.position();
    if (view.playing) view.pause(pos);
    else view.play(pos);
  };
  return { view, source: view.source, follow, onPlayer: setPlayer, toggle, stop: view.stop };
}
