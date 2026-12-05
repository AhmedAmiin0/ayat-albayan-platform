import { View } from 'react-native';
import { t } from '../../../../lib/i18n/i18n';
import { ErrorLine } from '../../../feedback/ErrorLine';
import { PlayerControls } from '../PlayerControls';
import { ProgressBar } from '../ProgressBar';
import type { AudioPlayerProps } from './AudioPlayer.types';
import { ResumeLine } from './ResumeLine';
import { useAudioPlayer } from './use-audio-player';

/**
 * The in-app audio player: play/pause, ±10 s, speed, and the saved stop.
 * The media itself is behind the AudioSource the app passes in.
 */
export function AudioPlayer(props: AudioPlayerProps) {
  const { player, from, failed, card } = useAudioPlayer(props);
  return (
    <View style={card}>
      <ResumeLine position={player.state.position} from={from} onStartOver={player.startOver} />
      <ProgressBar
        position={player.state.position}
        duration={player.state.duration}
        seek={player.seek}
      />
      <PlayerControls player={player} />
      {failed ? <ErrorLine message={t.audioPlayer.failed} /> : null}
    </View>
  );
}
