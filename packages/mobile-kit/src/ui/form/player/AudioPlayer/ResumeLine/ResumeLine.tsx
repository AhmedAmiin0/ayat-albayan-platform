import { formatClock } from '@ab/client-core';
import { Pressable, View } from 'react-native';
import { t } from '../../../../../lib/i18n/i18n';
import { type, useTheme } from '../../../../../theme';
import { AppText } from '../../../../primitives/AppText';
import { ltr } from '../../../../primitives/Ltr';
import type { ResumeLineProps } from './ResumeLine.types';

/** Shown while the saved stop is ahead of the start. */
export function ResumeLine({ player, from }: ResumeLineProps) {
  const { color } = useTheme();
  if (from <= 0 || player.state.position <= 0) return null;
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
      <AppText style={{ fontSize: type.size.xs, color: color.ink3 }}>
        {t.audioPlayer.resumeFrom.replace('{at}', ltr(formatClock(from)))}
      </AppText>
      <Pressable accessibilityRole="button" onPress={player.startOver} hitSlop={8}>
        <AppText style={{ fontSize: type.size.xs, color: color.lapis }}>
          {t.audioPlayer.startOver}
        </AppText>
      </Pressable>
    </View>
  );
}
