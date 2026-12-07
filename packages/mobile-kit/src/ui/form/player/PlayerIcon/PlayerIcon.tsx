import Svg, { Path } from 'react-native-svg';
import { PATHS } from './player-icon.paths';
import type { PlayerIconProps } from './PlayerIcon.types';

/** Brand-drawn in react-native-svg on both platforms; the button around it speaks. */
export function PlayerIcon({ name, color, size = 24 }: PlayerIconProps) {
  return (
    <Svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Path d={PATHS[name]} fill={color} />
    </Svg>
  );
}
