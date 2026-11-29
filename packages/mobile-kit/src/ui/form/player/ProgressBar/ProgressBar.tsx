import { View } from 'react-native';
import { t } from '../../../../lib/i18n/i18n';
import { shape } from '../../../../theme';
import { AppText } from '../../../primitives/AppText';
import { ltr } from '../../../primitives/Ltr';
import type { SeekBarProps } from './ProgressBar.types';
import { ACTIONS, claimTouch } from './progress-bar.helpers';
import { useProgressBar } from './use-progress-bar';

/** A screen reader swipes it 10 s; an unknown length shows a dash. */
export function ProgressBar({ position, duration, seek }: SeekBarProps) {
  const { color, setWidth, share, total, at, small, touch, onAction } = useProgressBar({
    position,
    duration,
    seek,
  });
  return (
    <View style={{ gap: 6 }}>
      <View
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={t.audioPlayer.seek}
        accessibilityValue={{
          text: t.audioPlayer.position.replace('{at}', at).replace('{total}', total),
        }}
        accessibilityActions={ACTIONS}
        onAccessibilityAction={onAction}
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        onStartShouldSetResponder={claimTouch}
        onMoveShouldSetResponder={claimTouch}
        onResponderGrant={touch}
        onResponderMove={touch}
        testID="player-seek"
        style={{ height: 44, justifyContent: 'center' }}
      >
        <View style={{ height: 6, borderRadius: shape.radius.pill, backgroundColor: color.sunk }}>
          <View
            style={{
              width: `${Math.round(share * 100)}%`,
              height: 6,
              borderRadius: shape.radius.pill,
              backgroundColor: color.lapisFill,
            }}
          />
        </View>
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <AppText style={small}>{ltr(at)}</AppText>
        <AppText style={small}>{ltr(total)}</AppText>
      </View>
    </View>
  );
}
