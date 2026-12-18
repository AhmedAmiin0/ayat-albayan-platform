import { useStore } from 'zustand';
import type { VideoStore } from './video-store.types';

/** A video is on the stage for this viewer. */
export const useVideoOpen = (video: VideoStore): boolean =>
  useStore(video.state, (s) => s.source !== null);
