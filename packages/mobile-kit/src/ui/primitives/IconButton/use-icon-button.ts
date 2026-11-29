import { shape, useTheme } from '../../../theme';
import type { PressStyle } from '../Button';
import { pressScale } from '../Button';
import { COMPACT_SLOP, COMPACT_WIDTH, iconButtonFill, iconButtonRadius } from './icon-button.helpers';
import type { IconButtonProps } from './IconButton.types';

export function useIconButton({ variant = 'ghost', disabled, compact, size }: IconButtonProps) {
  const { color } = useTheme();
  const off = disabled === true;
  const height = size ?? shape.control.touch;
  const pressStyle: PressStyle = ({ pressed }) => ({
    width: compact ? COMPACT_WIDTH : height,
    height,
    borderRadius: iconButtonRadius(variant),
    alignItems: 'center',
    justifyContent: 'center',
    opacity: off ? 0.45 : 1,
    backgroundColor: iconButtonFill(variant, color, pressed),
    transform: [{ scale: pressScale(pressed, off) }],
  });
  return { off, hitSlop: compact ? COMPACT_SLOP : undefined, pressStyle };
}
