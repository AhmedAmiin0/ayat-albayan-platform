import { View } from 'react-native';
import { t } from '../../../lib/i18n/i18n';
import { type, useTheme } from '../../../theme';
import { AppText } from '../AppText';
import { PILL } from './live-pill.styles';
import type { LivePillProps } from './LivePill.types';

/** A row's «live lesson» mark (docs/72 Part 7 item 4): the word carries it, the dot confirms. */
export function LivePill({ label }: LivePillProps) {
  const { color } = useTheme();
  return (
    <View style={[PILL.shell, { backgroundColor: color.lapisWash }]}>
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={[PILL.dot, { backgroundColor: color.lapis }]}
      />
      <AppText style={{ color: color.lapis, fontFamily: type.ui[600], fontSize: type.size['2xs'] }}>
        {label ?? t.lessonLive.pill}
      </AppText>
    </View>
  );
}
