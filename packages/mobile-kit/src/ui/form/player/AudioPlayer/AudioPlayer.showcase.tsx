import { View } from 'react-native';
import { space, useTheme } from '../../../../theme';
import type { CreateAudioSource } from '../audio-source.types';
import { AudioPlayer } from './AudioPlayer';

const none = () => undefined;

/** A silent media: the showcase shows the controls without loading a file. */
const silent: CreateAudioSource = () => ({
  play: none,
  pause: none,
  seekTo: none,
  setRate: none,
  release: none,
});

/**
 * A player at rest and an LTR player, in the current scheme (flip the device to dark).
 * Every control is a 44 pt target; nothing here animates, so reduced motion changes nothing.
 */
export function AudioPlayerShowcase() {
  const { color } = useTheme();
  return (
    <View style={{ gap: space[4], padding: space[4], backgroundColor: color.page }}>
      <AudioPlayer id="showcase-rtl" url="https://example.com/a.mp3" createSource={silent} />
      <View testID="showcase-ltr" style={{ direction: 'ltr' }}>
        <AudioPlayer id="showcase-ltr" url="https://example.com/a.mp3" createSource={silent} />
      </View>
    </View>
  );
}
