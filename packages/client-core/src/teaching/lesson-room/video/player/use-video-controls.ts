import type { VideoSource } from '@ab/shared/video';
import { useState } from 'react';
import { useRoomVideo } from '../store/use-room-video';
import type { VideoStore } from '../store/video-store.types';
import { usePlayerFollow } from './use-player-follow';
import type { VideoControls, VideoPlayerPort } from './video-player.port';

/** One string per source, so a failure belongs to the video that failed, never the next one. */
const KEY: Readonly<Record<VideoSource['k'], (s: VideoSource) => string>> = {
  yt: (s) => (s.k === 'yt' ? `yt:${s.id}` : ''),
  url: (s) => (s.k === 'url' ? `url:${s.u}` : ''),
};
const keyOf = (source: VideoSource | null): string => (source ? KEY[source.k](source) : '');

/**
 * A video stage's logic on any platform: the room's video, the local player kept on its second,
 * and play/pause from wherever the player really is.
 */
export function useVideoControls(video: VideoStore): VideoControls {
  const view = useRoomVideo(video);
  const [player, setPlayer] = useState<VideoPlayerPort | null>(null);
  const [failedFor, setFailedFor] = useState<string | null>(null);
  const key = keyOf(view.source);
  const follow = usePlayerFollow(video, player);
  const toggle = () => {
    const pos = video.position();
    if (view.playing) view.pause(pos);
    else view.play(pos);
  };
  return {
    view,
    source: view.source,
    follow,
    onPlayer: setPlayer,
    toggle,
    stop: view.stop,
    failed: failedFor === key,
    onFailed: () => setFailedFor(key),
  };
}
