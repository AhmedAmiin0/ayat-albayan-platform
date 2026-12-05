import { shape, useTheme } from '../../../theme';
import type { PasswordToggleView } from './PasswordToggle.types';

export function usePasswordToggle(shown: boolean): PasswordToggleView {
  const { color } = useTheme();
  return {
    strike: shown,
    ink: color.ink2,
    frame: ({ pressed }) => ({
      position: 'absolute',
      top: 0,
      bottom: 0,
      end: 0,
      width: shape.control.touch,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: shape.radius.md,
      backgroundColor: pressed ? color.lapisWash : 'transparent',
    }),
  };
}
