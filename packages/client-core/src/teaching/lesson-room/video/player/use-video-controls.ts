import type { VideoSource } from '@ab/shared/video';
import { useState } from 'react';
import { useRoomVideo } from '../store/use-room-video';
import type { VideoStore } from '../store/video-store.types';
import { usePlayerFollow } from './use-player-follow';
import type { VideoPlayerPort } from './video-player.port';

/** One string per source, so a failure belongs to the video that failed, never the next one. */
const keyOf = (source: VideoSource | null): string =>
  source === null ? '' : source.k === 'yt' ? `yt:${source.id}` : `url:${source.u}`;

/**
 * A video stage's logic on any platform: the room's video, the local player kept on its second,
 * and play/pause from wherever the player really is.
 */
export function useVideoControls(video: VideoStore) {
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
    /** This video could not play here (a dead link, an embed its owner blocked). */
    failed: failedFor === key,
    onFailed: () => setFailedFor(key),
  };
}
