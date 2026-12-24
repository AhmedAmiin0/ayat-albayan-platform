import { View } from 'react-native';
import { space, type, useTheme } from '../../../../../theme';
import { AppText } from '../../../../primitives/AppText';
import { HEAD_SCALE } from '../../calendar-look';
import { AXIS } from '../calendar-week.helpers';
import type { HourAxisProps } from './HourAxis.types';

/** The hours down the start side; each label sits under its hour line. */
export function HourAxis({ marks, from, hour, label }: HourAxisProps) {
  const { color } = useTheme();
  return (
    <View importantForAccessibility="no-hide-descendants" style={{ width: AXIS }}>
      {marks.map((mark) => (
        <AppText
          key={mark}
          numberOfLines={1}
          adjustsFontSizeToFit
          maxFontSizeMultiplier={HEAD_SCALE}
          style={{
            position: 'absolute',
            top: (mark - from) * hour,
            start: 0,
            end: space[1],
            fontSize: type.size['2xs'],
            color: color.ink3,
            fontVariant: ['tabular-nums'],
          }}
        >
          {label(mark)}
        </AppText>
      ))}
    </View>
  );
}
