import { lazy } from 'react';

// expo-video's native module loads only once a direct video plays, never with the room itself.
export const LazyDirectPlayer = lazy(async () => {
  const { DirectPlayer } = await import('./DirectPlayer');
  return { default: DirectPlayer };
});
