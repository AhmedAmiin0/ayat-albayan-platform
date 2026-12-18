import { Suspense } from 'react';
import { t } from '../../../../lib/i18n/i18n';
import { AppText } from '../../../../ui';
import { space, type, useTheme } from '../../../../theme';
import { LazyDirectPlayer } from './direct-player.lazy';
import type { StagePlayerProps } from './StagePlayer.types';
import { LazyYouTubePlayer } from './youtube-player.lazy';

/** expo-video for a direct link, the web view for YouTube; each loads only when it plays. */
export function StagePlayer({ source, controls, ...player }: StagePlayerProps) {
  const { color } = useTheme();
  return (
    <Suspense
      fallback={
        <AppText
          accessibilityLiveRegion="polite"
          style={{
            margin: space[4],
            textAlign: 'center',
            fontSize: type.size.sm,
            color: color.onInverse,
          }}
        >
          {t.classroom.video.loading}
        </AppText>
      }
    >
      {source.k === 'url' ? (
        <LazyDirectPlayer url={source.u} controls={controls} {...player} />
      ) : (
        <LazyYouTubePlayer key={source.id} id={source.id} {...player} />
      )}
    </Suspense>
  );
}
