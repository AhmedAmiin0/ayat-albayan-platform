import Svg, { Path } from 'react-native-svg';
import { PERSON } from './person-glyph.helpers';
import type { PersonGlyphProps } from './PersonGlyph.types';

export function PersonGlyph({ size, color }: PersonGlyphProps) {
  return (
    <Svg
      testID="avatar-glyph"
      viewBox="0 0 20 20"
      width={size}
      height={size}
      fill="none"
      stroke={color}
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <Path d={PERSON} />
    </Svg>
  );
}
