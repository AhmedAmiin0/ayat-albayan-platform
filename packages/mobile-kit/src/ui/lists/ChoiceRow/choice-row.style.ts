import type { TextStyle, ViewStyle } from 'react-native';
import { shape, space, type, type Palette } from '../../../theme';
import type { ChoiceRowLook } from './ChoiceRow.types';

/** Read as unavailable but still legible (WCAG 1.4.3 exempts disabled controls). */
const DIMMED = 0.45;

const fill = (color: Palette, { selected, pressed }: ChoiceRowLook): string => {
  const rest = pressed ? color.sunk : color.raised;
  return selected ? color.lapisWash : rest;
};

/**
 * One edge width in both states, so choosing a row never moves the list. The accent is the text
 * one: the fill accent is under 3:1 on the dark wash.
 */
export function rowStyle(color: Palette, look: ChoiceRowLook): ViewStyle {
  return {
    minHeight: shape.row.compact,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[3],
    paddingHorizontal: space[3],
    paddingVertical: space[2],
    borderRadius: shape.radius.lg,
    borderWidth: shape.stroke.bold,
    borderColor: look.selected ? color.lapis : color.ruleInput,
    backgroundColor: fill(color, look),
    opacity: look.disabled ? DIMMED : 1,
  };
}

export const words: ViewStyle = { flex: 1, gap: space[1] };

/** The tag drops under a long name instead of squeezing it. */
export const titleLine: ViewStyle = {
  flexDirection: 'row',
  flexWrap: 'wrap',
  alignItems: 'center',
  columnGap: space[2],
  rowGap: space[1],
};

export const titleText = (color: Palette): TextStyle => ({
  flexShrink: 1,
  fontFamily: type.ui[600],
  fontSize: type.size.body,
  lineHeight: type.lineHeight(type.size.body),
  color: color.ink,
});

export const subtitleText = (color: Palette): TextStyle => ({
  fontFamily: type.ui[400],
  fontSize: type.size.sm,
  lineHeight: type.lineHeight(type.size.sm),
  color: color.ink2,
});

export const tagText = (color: Palette): TextStyle => ({
  fontFamily: type.ui[600],
  fontSize: type.size.xs,
  lineHeight: type.lineHeight(type.size.xs),
  color: color.lapis,
  borderWidth: shape.stroke.thin,
  borderColor: color.lapis,
  borderRadius: shape.radius.sm,
  paddingHorizontal: space[2],
});

export const ringStyle = (color: Palette, selected: boolean): ViewStyle => ({
  width: space[5],
  height: space[5],
  alignItems: 'center',
  justifyContent: 'center',
  borderRadius: shape.radius.pill,
  borderWidth: shape.stroke.bold,
  borderColor: selected ? color.lapis : color.ruleInput,
});

export const dotStyle = (color: Palette): ViewStyle => ({
  width: space[3],
  height: space[3],
  borderRadius: shape.radius.pill,
  backgroundColor: color.lapis,
});
