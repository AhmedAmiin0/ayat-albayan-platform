import type { ViewStyle } from 'react-native';
import { shape, useTheme } from '../../../theme';
import { buttonLook, pressScale } from './button-look';
import type { ButtonProps, PressStyle } from './Button.types';

const WITH_ICON: ViewStyle = { flexDirection: 'row', alignItems: 'center' };
/**
 * A lone label spans the button by stretching across a column. It must never grow along a row:
 * React Native then lays the button out over all the width its own row has, so the text beside
 * it is left none and wraps letter by letter.
 */
const LABEL_ONLY: ViewStyle = { flexDirection: 'column', alignItems: 'stretch' };

export function useButton({ variant = 'primary', busy = false, disabled, icon }: ButtonProps) {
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
      ...(icon ? WITH_ICON : LABEL_ONLY),
      gap: 8,
      justifyContent: 'center',
      opacity: off ? 0.45 : 1,
      backgroundColor: look.bg,
      transform: [{ scale: pressScale(pressed, off) }],
    };
  };
  return { off, busy, ink: buttonLook(variant, color, false).ink, pressStyle };
}
