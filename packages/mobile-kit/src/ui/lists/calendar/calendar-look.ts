import type { PressableStateCallbackType, ViewStyle } from 'react-native';
import type { Glyph, StatusStyle } from '@ab/money';
import type { Palette } from '../../../theme';
import { toneColors } from '../../feedback/StatusChip';
import type { ItemColors } from './calendar.types';

/** Text grows with the phone's size up to what an hour row and a month line still hold. */
export const MAX_SCALE = 1.6;

/** Day heads and hour labels sit in fixed rows: they grow less than the lessons' words. */
export const HEAD_SCALE = 1.3;

/** A hollow (to confirm) or struck (cancelled) glyph draws an outline instead of a fill. */
const OUTLINED: readonly Glyph[] = ['hollow', 'struck'];

export const itemScale = (fontScale: number): number => Math.min(Math.max(fontScale, 1), MAX_SCALE);

/**
 * The status look of a block or a line: its tone, an outline for a hollow glyph, and a dashed
 * outline with struck words for a cancelled one.
 */
export function itemColors(color: Palette, look: StatusStyle): ItemColors {
  const tone = toneColors(color, look.tone);
  const struck = look.glyph === 'struck';
  return {
    fill: OUTLINED.includes(look.glyph) ? 'transparent' : tone.bg,
    bar: tone.fg,
    border: struck ? 'dashed' : 'solid',
    struck,
  };
}

/** A pressable's style that takes `fill` while it is held down. */
export const whenPressed =
  (base: ViewStyle, fill: string) =>
  ({ pressed }: PressableStateCallbackType): ViewStyle =>
    pressed ? { ...base, backgroundColor: fill } : base;
