import type { ViewStyle } from 'react-native';
import { shape, space, type useTheme } from '@ab/mobile-kit';

type Palette = ReturnType<typeof useTheme>['color'];

/** A pipeline card's raised box (a lead or a deal), dimmed while its move waits. */
export const cardBox = (color: Palette, busy: boolean): ViewStyle => ({
  gap: space[1],
  padding: space[3],
  borderRadius: shape.radius.lg,
  borderWidth: 1,
  borderColor: color.rule,
  backgroundColor: color.raised,
  opacity: busy ? 0.5 : 1,
});
