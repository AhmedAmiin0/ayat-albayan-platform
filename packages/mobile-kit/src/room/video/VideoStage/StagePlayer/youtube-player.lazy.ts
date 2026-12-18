import { lazy } from 'react';

// The web view's native module loads only once a YouTube video plays, never with the room itself.
export const LazyYouTubePlayer = lazy(async () => {
  const { YouTubePlayer } = await import('./YouTubePlayer');
  return { default: YouTubePlayer };
});
