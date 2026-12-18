import { View } from 'react-native';
import { t } from '../../../../lib/i18n/i18n';
import { Button } from '../../../../ui';
import { space } from '../../../../theme';
import type { StageControlsProps } from './StageControls.types';

/** The controller's row under the video: play or pause for everyone, and stop it for everyone. */
export function StageControls({ playing, onToggle, onStop }: StageControlsProps) {
  return (
    <View style={{ flexDirection: 'row', gap: space[2] }}>
      <View style={{ flex: 1 }}>
        <Button
          variant="secondary"
          label={playing ? t.classroom.video.pause : t.classroom.video.play}
          onPress={onToggle}
        />
      </View>
      <View style={{ flex: 1 }}>
        <Button
          variant="danger"
          label={t.classroom.video.stop}
          accessibilityHint={t.classroom.video.stopHint}
          onPress={onStop}
        />
      </View>
    </View>
  );
}
