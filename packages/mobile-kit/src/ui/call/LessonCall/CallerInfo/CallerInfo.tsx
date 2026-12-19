import { View } from 'react-native';
import { AppText } from '../../../primitives/AppText';
import { callerStyles } from './caller-info.styles';
import type { CallerInfoProps } from './CallerInfo.types';

/** Who is ringing (the screen's title, wrapping when long), why, and the lesson's time and type. */
export function CallerInfo({ c, name, subtitle, chip }: CallerInfoProps) {
  const s = callerStyles(c);
  return (
    <View style={s.block}>
      <AppText accessibilityRole="header" style={s.title}>
        {name}
      </AppText>
      <AppText style={s.subtitle}>{subtitle}</AppText>
      <View testID="call-chip" style={s.chip}>
        <AppText style={s.chipText}>{chip}</AppText>
      </View>
    </View>
  );
}
