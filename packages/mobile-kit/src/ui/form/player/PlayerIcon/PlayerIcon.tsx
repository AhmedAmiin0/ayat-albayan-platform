import Svg, { Path } from 'react-native-svg';
import type { PlayerIconProps } from './PlayerIcon.types';
import { PATHS } from './player-icon.helpers';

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
