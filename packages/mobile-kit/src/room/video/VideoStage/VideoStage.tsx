import { Suspense } from 'react';
import { View } from 'react-native';
import { t } from '../../../lib/i18n/i18n';
import { Button, ErrorLine } from '../../../ui';
import { shape, space, useTheme } from '../../../theme';
import { LazyDirectPlayer } from './direct-player.lazy';
import { StageControls } from './StageControls';
import type { VideoStageProps } from './VideoStage.types';
import { useVideoStage } from './use-video-stage';
import { LazyYouTubePlayer } from './youtube-player.lazy';

/** The shared video over the cameras; whoever may control it gets play, pause and stop. */
export function VideoStage(props: VideoStageProps) {
  const { color } = useTheme();
  const { view, source, follow, onPlayer, toggle, failed, onFailed } = useVideoStage(props);
  if (!source) return null;
  return (
    <View testID="video-stage" style={{ flex: 2, gap: space[2], paddingHorizontal: space[2] }}>
      <View
        style={{
          flex: 1,
          borderRadius: shape.radius.lg,
          overflow: 'hidden',
          backgroundColor: color.inverse,
        }}
      >
        {source.k === 'url' ? (
          <Suspense fallback={null}>
            <LazyDirectPlayer
              url={source.u}
              controls={view.canControl}
              events={follow.events}
              onPlayer={onPlayer}
              onFailed={onFailed}
            />
          </Suspense>
        ) : (
          <Suspense fallback={null}>
            <LazyYouTubePlayer
              key={source.id}
              id={source.id}
              events={follow.events}
              onPlayer={onPlayer}
              onFailed={onFailed}
            />
          </Suspense>
        )}
      </View>
      {failed ? <ErrorLine message={t.classroom.video.failed} /> : null}
      {follow.blocked ? <Button label={t.classroom.video.tapToPlay} onPress={follow.tap} /> : null}
      {view.canControl ? (
        <StageControls playing={view.playing} onToggle={toggle} onStop={view.stop} />
      ) : null}
    </View>
  );
}
