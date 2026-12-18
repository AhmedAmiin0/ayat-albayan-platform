import { Suspense } from 'react';
import { LazyDirectPlayer } from './direct-player.lazy';
import type { StagePlayerProps } from './StagePlayer.types';
import { LazyYouTubePlayer } from './youtube-player.lazy';

/** expo-video for a direct link, the web view for YouTube; each loads only when it plays. */
export function StagePlayer({ source, controls, ...player }: StagePlayerProps) {
  return (
    <Suspense fallback={null}>
      {source.k === 'url' ? (
        <LazyDirectPlayer url={source.u} controls={controls} {...player} />
      ) : (
        <LazyYouTubePlayer key={source.id} id={source.id} {...player} />
      )}
    </Suspense>
  );
}
