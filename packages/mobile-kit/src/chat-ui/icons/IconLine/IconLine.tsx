import Svg, { Path } from 'react-native-svg';
import { hiddenIcon } from './hidden-icon';
import type { IconLineProps } from './IconLine.types';

/** One stroked path on the 24 grid (1.75 stroke, as the tab icons); every chat icon uses it. */
export function IconLine({ color, size = 22, d }: IconLineProps) {
  return (
    <Svg
      {...hiddenIcon}
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke={color}
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <Path d={d} />
    </Svg>
  );
}
