import { t } from '../../../../../lib/i18n/i18n';
import { NativeVideoView } from '../../../expo-video.adapter';
import type { DirectPlayerProps } from './DirectPlayer.types';
import { useDirectPlayer } from './use-direct-player';

/** A direct https video in expo-video; never cropped. */
export function DirectPlayer(props: DirectPlayerProps) {
  const { player } = useDirectPlayer(props);
  return (
    <NativeVideoView
      testID="video-direct"
      accessibilityLabel={t.classroom.video.stage}
      player={player}
      nativeControls={props.controls}
      contentFit="contain"
      style={{ flex: 1 }}
    />
  );
}
