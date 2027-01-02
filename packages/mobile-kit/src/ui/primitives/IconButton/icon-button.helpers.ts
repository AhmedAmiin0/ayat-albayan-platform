import { shape } from '../../../theme';
import type { Palette } from '../Button';
import type { IconButtonVariant } from './IconButton.types';

const FILL: Record<IconButtonVariant, (color: Palette, pressed: boolean) => string> = {
  filled: (color, pressed) => (pressed ? color.lapisHover : color.lapisFill),
  ghost: (color, pressed) => (pressed ? color.lapisWash : 'transparent'),
  inverse: (color, pressed) => (pressed ? color.ink3 : 'transparent'),
};

const RADIUS: Record<IconButtonVariant, number> = {
  filled: shape.radius.pill,
  ghost: shape.radius.md,
  inverse: shape.radius.md,
};

export const iconButtonFill = (variant: IconButtonVariant, color: Palette, pressed: boolean) =>
  FILL[variant](color, pressed);

export const iconButtonRadius = (variant: IconButtonVariant) => RADIUS[variant];

/** A compact button keeps the 44pt target through 5pt of hitSlop on each side. */
export const COMPACT_WIDTH = 34;
export const COMPACT_SLOP = { left: 5, right: 5 };
