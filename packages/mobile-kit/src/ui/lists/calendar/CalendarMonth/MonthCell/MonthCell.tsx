import type { TimedItem } from '@ab/schedule';
import { Pressable, View } from 'react-native';
import { shape, space, type, useTheme } from '../../../../../theme';
import { AppText } from '../../../../primitives/AppText';
import { MAX_SCALE } from '../../calendar-look';
import { MonthLine } from './MonthLine';
import type { MonthCellProps } from './MonthCell.types';
import { useMonthCell } from './use-month-cell';

/** One day: its number (today in a green disc), its first lines and «+n»; opens the day. */
export function MonthCell<L extends TimedItem>(props: MonthCellProps<L>) {
  const { color } = useTheme();
  const c = useMonthCell(props);
  return (
    <Pressable
      testID={`calendar-day-${props.cell.date}`}
      accessibilityRole="button"
      accessibilityLabel={c.label}
      accessibilityHint={c.hint}
      onPress={() => props.onDay(props.cell.date)}
      style={c.style}
    >
      <View
        testID={props.cell.today ? 'calendar-today' : undefined}
        style={{
          alignSelf: 'center',
          minWidth: props.size.head - space[1],
          borderRadius: shape.radius.pill,
          backgroundColor: props.cell.today ? color.lapisFill : 'transparent',
        }}
      >
        <AppText
          numberOfLines={1}
          maxFontSizeMultiplier={MAX_SCALE}
          style={{
            textAlign: 'center',
            fontFamily: type.ui[props.cell.today ? 700 : 500],
            fontSize: type.size.sm,
            lineHeight: type.lineHeight(type.size.sm),
            color: props.cell.today ? color.onLapis : c.ink,
          }}
        >
          {props.day.number}
        </AppText>
      </View>
      {props.cell.lines.map((item) => (
        <MonthLine key={item.id} item={item} text={props.text} />
      ))}
      {c.more === null ? null : (
        <AppText
          numberOfLines={1}
          maxFontSizeMultiplier={MAX_SCALE}
          style={{ fontSize: type.size['2xs'], color: color.ink3, textAlign: 'center' }}
        >
          {c.more}
        </AppText>
      )}
    </Pressable>
  );
}
