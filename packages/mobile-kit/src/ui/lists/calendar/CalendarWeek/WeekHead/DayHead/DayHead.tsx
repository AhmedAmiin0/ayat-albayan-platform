import { Pressable, View } from 'react-native';
import { shape, space, type, useTheme } from '../../../../../../theme';
import { AppText } from '../../../../../primitives/AppText';
import { whenPressed } from '../../../calendar-look';
import type { DayHeadProps } from './DayHead.types';

const SCALE = 1.3;
const FRAME = {
  flex: 1,
  minHeight: shape.control.touch,
  alignItems: 'center',
  justifyContent: 'center',
  paddingVertical: space[1],
  borderRadius: shape.radius.md,
} as const;

/** One day's head: the short weekday over its number, today in a green disc; opens the day. */
export function DayHead({ date, text, onDay }: DayHeadProps) {
  const { color } = useTheme();
  const style = whenPressed(FRAME, color.sunk);
  return (
    <Pressable
      testID={`calendar-head-${date}`}
      accessibilityRole="button"
      accessibilityLabel={text.spoken}
      onPress={() => onDay(date)}
      style={style}
    >
      <AppText
        numberOfLines={1}
        maxFontSizeMultiplier={SCALE}
        style={{ textAlign: 'center', fontSize: type.size['2xs'], color: color.ink3 }}
      >
        {text.weekday}
      </AppText>
      <View
        style={{
          minWidth: shape.control.dense - space[1],
          borderRadius: shape.radius.pill,
          backgroundColor: text.today ? color.lapisFill : 'transparent',
        }}
      >
        <AppText
          numberOfLines={1}
          maxFontSizeMultiplier={SCALE}
          style={{
            textAlign: 'center',
            fontFamily: type.ui[text.today ? 700 : 600],
            fontSize: type.size.sm,
            color: text.today ? color.onLapis : color.ink,
          }}
        >
          {text.number}
        </AppText>
      </View>
    </Pressable>
  );
}
