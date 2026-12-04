import { View } from 'react-native';
import { shape } from '../../../theme';
import { WaveBars } from '../WaveBars';
import { claim, keep } from './waveform.helpers';
import type { WaveformProps } from './Waveform.types';
import { useWaveform } from './use-waveform';

/**
 * ~28 bars (voice-math waveBars), the played part in the brand colour, a dot at the position; fills
 * from the reading start (the right in Arabic). A drag moves the dot and seeks once, on release.
 */
export function Waveform({ seed, progress, label, onSeek, seek }: WaveformProps) {
  const { a11y, shown, onLayout, onStep, onHold, onRelease, onDrop } = useWaveform({
    progress,
    onSeek,
    seek,
  });
  return (
    <View
      testID="voice-wave"
      {...a11y}
      accessibilityRole="adjustable"
      accessibilityLabel={label}
      onAccessibilityAction={onStep}
      onLayout={onLayout}
      onStartShouldSetResponder={claim}
      onMoveShouldSetResponder={claim}
      onResponderTerminationRequest={keep}
      onResponderGrant={onHold}
      onResponderMove={onHold}
      onResponderRelease={onRelease}
      onResponderTerminate={onDrop}
      style={{ flex: 1, height: shape.control.touch, justifyContent: 'center' }}
    >
      <WaveBars seed={seed} shown={shown} />
    </View>
  );
}
