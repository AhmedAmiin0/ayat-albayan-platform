import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { useEffect, useRef, useState } from 'react';
import { claimPlayback, releasePlayback } from '@/core/lib/audio';

/** How long a fetched note may take to load before the bubble says it failed. */
export const LOAD_MS = 15_000;

/** The URL is pinned on mount so a refetched signed URL never restarts playback. */
export function useVoicePlayback(id: string, url: string, onFail: () => void) {
  const [source] = useState(url);
  const player = useAudioPlayer(source);
  const status = useAudioPlayerStatus(player);
  const autoplayed = useRef(false);
  const start = () => {
    claimPlayback(id, () => player.pause());
    player.play();
  };
  useEffect(() => {
    if (!status.isLoaded || autoplayed.current) return;
    autoplayed.current = true;
    claimPlayback(id, () => player.pause());
    player.play();
  }, [status.isLoaded, id, player]);
  useEffect(() => {
    if (status.isLoaded) return;
    const timer = setTimeout(onFail, LOAD_MS);
    return () => clearTimeout(timer);
  }, [status.isLoaded, onFail]);
  useEffect(() => () => releasePlayback(id), [id]);
  return { player, status, start };
}
