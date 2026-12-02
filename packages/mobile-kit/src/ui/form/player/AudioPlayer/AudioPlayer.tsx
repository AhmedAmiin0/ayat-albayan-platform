import { View } from 'react-native';
import { t } from '../../../../lib/i18n/i18n';
import { useTheme } from '../../../../theme';
import { ErrorLine } from '../../../feedback/ErrorLine';
import { raisedCard } from '../../../surface/surface';
import { PlayerControls } from '../PlayerControls';
import { ProgressBar } from '../ProgressBar';
import type { AudioPlayerProps } from './AudioPlayer.types';
import { ResumeLine } from './ResumeLine';
import { useAudioPlayer } from './use-audio-player';

/**
 * The in-app audio player: play/pause, ±10 s, speed, and the saved stop.
 * The media itself is behind the AudioSource the app passes in.
 */
export function AudioPlayer({ id, url, createSource }: AudioPlayerProps) {
  const { color } = useTheme();
  const { from, player } = useAudioPlayer({ id, url, createSource });
  return (
    <View style={[raisedCard(color, 16), { padding: 16, gap: 14 }]}>
      <ResumeLine player={player} from={from} />
      <ProgressBar
        position={player.state.position}
        duration={player.state.duration}
        seek={player.seek}
      />
      <PlayerControls player={player} />
      {player.state.status === 'failed' ? <ErrorLine message={t.audioPlayer.failed} /> : null}
    </View>
  );
}
