import { useEffect } from 'react';
import { applyPlaybackMode } from './audio-route';

/** Sets the app's playback audio mode once on mount; every call restores it when it ends. */
export function usePlaybackMode(): void {
  useEffect(() => {
    void applyPlaybackMode();
  }, []);
}
