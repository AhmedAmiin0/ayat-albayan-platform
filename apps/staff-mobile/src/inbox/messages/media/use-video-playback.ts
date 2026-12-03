import { useVideoPlayer, type VideoPlayerStatus } from 'expo-video';
import { useEffect, useState } from 'react';
import { claimPlayback, releasePlayback } from '@/core/lib/audio';

/** Plays the pinned URL as the one playing media and reports a load error once. */
export function useVideoPlayback(id: string, url: string, onFail: () => void) {
  const [source] = useState(url);
  const player = useVideoPlayer(source, (p) => p.play());
  const [status, setStatus] = useState<VideoPlayerStatus>(player.status);
  useEffect(() => {
    claimPlayback(id, () => player.pause());
    const sub = player.addListener('statusChange', (e) => setStatus(e.status));
    return () => {
      sub.remove();
      releasePlayback(id);
    };
  }, [id, player]);
  useEffect(() => {
    if (status === 'error') onFail();
  }, [status, onFail]);
  return { player, status };
}
