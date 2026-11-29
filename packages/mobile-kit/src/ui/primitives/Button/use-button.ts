import { shape, useTheme } from '../../../theme';
import { buttonLook, pressScale } from './button-look';
import type { ButtonProps, PressStyle } from './Button.types';

export function useButton({ variant = 'primary', busy = false, disabled }: ButtonProps) {
  const { color } = useTheme();
  const off = busy || disabled === true;
  const pressStyle: PressStyle = ({ pressed }) => {
    const look = buttonLook(variant, color, pressed);
    return {
      minHeight: shape.control.comfort,
      paddingHorizontal: 12,
      borderRadius: shape.radius.md,
      borderWidth: look.edge,
      borderColor: look.edgeColor,
      flexDirection: 'row',
      gap: 8,
      alignItems: 'center',
      justifyContent: 'center',
      opacity: off ? 0.45 : 1,
      backgroundColor: look.bg,
      transform: [{ scale: pressScale(pressed, off) }],
    };
  };
  return { off, busy, ink: buttonLook(variant, color, false).ink, pressStyle };
}
