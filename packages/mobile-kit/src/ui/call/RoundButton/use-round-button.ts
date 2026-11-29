import { useTheme } from '../../../theme';
import { useA11yPref } from '../../primitives/use-a11y-pref';
import { roundLook } from './round-look';
import type { RoundLook, RoundTone } from './RoundButton.types';

export function useRoundButton(tone: RoundTone, pressed: boolean | undefined): RoundLook {
  const { color } = useTheme();
  const opaque = useA11yPref('reduceTransparency');
  return roundLook({ tone, pressed, color, opaque });
}
