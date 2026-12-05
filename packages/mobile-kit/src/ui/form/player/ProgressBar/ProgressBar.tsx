import { View } from 'react-native';
import { t } from '../../../../lib/i18n/i18n';
import { AppText } from '../../../primitives/AppText';
import { ltr } from '../../../primitives/Ltr';
import type { ProgressBarProps } from './ProgressBar.types';
import { useProgressBar } from './use-progress-bar';

/** The seek bar: a tap or drag lands on its share, a screen reader adjusts it 10 s a swipe. */
export function ProgressBar(props: ProgressBarProps) {
  const view = useProgressBar(props);
  return (
    <View style={{ gap: 6 }}>
      <View
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={t.audioPlayer.seek}
        accessibilityValue={{ text: view.spoken }}
        accessibilityActions={view.actions}
        onAccessibilityAction={view.onAction}
        onLayout={view.onLayout}
        onStartShouldSetResponder={view.claim}
        onMoveShouldSetResponder={view.claim}
        onResponderGrant={view.touch}
        onResponderMove={view.touch}
        testID="player-seek"
        style={view.hit}
      >
        <View style={view.track}>
          <View style={view.fill} />
        </View>
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <AppText style={view.clock}>{ltr(view.at)}</AppText>
        <AppText style={view.clock}>{ltr(view.total)}</AppText>
      </View>
    </View>
  );
}
