import { View } from 'react-native';
import { shape, space, type, useTheme } from '../../../../../../theme';
import { AppText } from '../../../../../primitives/AppText';
import { itemColors, MAX_SCALE } from '../../../calendar-look';
import type { MonthLineProps } from './MonthLine.types';

/** One lesson in a day: time and name cut with an ellipsis, in its status look. */
export function MonthLine<L>({ item, text }: MonthLineProps<L>) {
  const { color } = useTheme();
  const look = itemColors(color, text.look(item));
  return (
    <View
      style={{
        marginTop: space[1] / 2,
        paddingHorizontal: space[1] / 2,
        borderRadius: shape.radius.xs,
        borderStartWidth: shape.stroke.bold,
        borderStyle: look.border,
        borderColor: look.bar,
        backgroundColor: look.fill,
      }}
    >
      <AppText
        numberOfLines={1}
        ellipsizeMode="tail"
        maxFontSizeMultiplier={MAX_SCALE}
        style={{
          fontSize: type.size['2xs'],
          lineHeight: type.lineHeight(type.size['2xs']),
          color: color.ink,
          textDecorationLine: look.struck ? 'line-through' : 'none',
        }}
      >
        {`${text.time(item)} ${text.title(item)}`}
      </AppText>
    </View>
  );
}
