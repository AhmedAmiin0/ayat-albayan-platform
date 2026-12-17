import type { PressableStateCallbackType } from 'react-native';
import { useTheme } from '../../../theme';
import { useA11yPref } from '../../primitives/use-a11y-pref';
import { roundLook } from './round-look';
import type { RoundButtonProps } from './RoundButton.types';

export function useRoundButton({ tone, pressed }: Pick<RoundButtonProps, 'tone' | 'pressed'>) {
  const { color } = useTheme();
  const opaque = useA11yPref('reduceTransparency');
  const { fill, ink, edge, liquid } = roundLook({ tone, pressed, color, opaque });
  const selected = pressed === undefined ? undefined : { selected: pressed };
  const pressStyle = ({ pressed: down }: PressableStateCallbackType) => ({
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: fill,
    ...edge,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    opacity: down ? 0.85 : 1,
  });
  return { ink, liquid, selected, pressStyle };
}
