import type { TextStyle, ViewStyle } from 'react-native';
import { shape, space, type } from '../../../../theme';
import type { ChipInk } from './WeekdayTimePicker.types';

/** Chips a row in the time sheet; four rows show before the list scrolls. */
export const CHIP_COLUMNS = 3;
const SHOWN_ROWS = 4;
const CHIP_HEIGHT = shape.control.comfort + space[2];
const ROW_PITCH = CHIP_HEIGHT + space[2];

export const section: ViewStyle = { gap: space[4] };
export const stack: ViewStyle = { gap: space[2] };
export const dayRow: ViewStyle = { flexDirection: 'row', flexWrap: 'wrap', gap: space[2] };

/** The bounded box the chip list scrolls in (a LazyList fills its parent). */
export const chipBox = (count: number): ViewStyle => ({
  height: Math.min(Math.ceil(count / CHIP_COLUMNS), SHOWN_ROWS) * ROW_PITCH,
});

export const chipCell: ViewStyle = { flex: 1, paddingHorizontal: space[1] };

export const chip = (look: ChipInk): ViewStyle => ({
  minHeight: CHIP_HEIGHT,
  justifyContent: 'center',
  alignItems: 'center',
  paddingHorizontal: space[2],
  borderRadius: shape.radius.md,
  borderWidth: shape.stroke.thin,
  borderColor: look.edge,
  backgroundColor: look.fill,
});

export const chipTime = (ink: string): TextStyle => ({
  fontFamily: type.ui[600],
  fontSize: type.size.sm,
  lineHeight: type.lineHeight(type.size.sm),
  color: ink,
  fontVariant: ['tabular-nums'],
});

export const chipSub = (ink: string): TextStyle => ({
  fontFamily: type.ui[500],
  fontSize: type.size['2xs'],
  lineHeight: type.lineHeight(type.size['2xs']),
  color: ink,
});

export const heading = (ink: string): TextStyle => ({
  fontFamily: type.ui[600],
  fontSize: type.size.sm,
  lineHeight: type.lineHeight(type.size.sm),
  color: ink,
});

export const body = (ink: string): TextStyle => ({
  fontFamily: type.ui[400],
  fontSize: type.size.sm,
  lineHeight: type.lineHeight(type.size.sm),
  color: ink,
});
