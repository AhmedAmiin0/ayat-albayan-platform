import Svg, { Path } from 'react-native-svg';
import { shape } from '../../../../theme';
import type { BrokenLinkMarkProps } from './BrokenLinkMark.types';

/** The empty-state rhombus, struck through: the link leads nowhere here. Decorative. */
export function BrokenLinkMark({ color }: BrokenLinkMarkProps) {
  return (
    <Svg
      viewBox="0 0 48 48"
      width={shape.control.comfort}
      height={shape.control.comfort}
      color={color}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Path d="M24 4 44 24 24 44 4 24Z" fill="none" stroke="currentColor" strokeWidth={1.5} />
      <Path d="M12 36 36 12" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" />
    </Svg>
  );
}
