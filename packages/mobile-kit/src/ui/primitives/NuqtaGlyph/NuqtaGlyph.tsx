import Svg, { Path } from 'react-native-svg';
import { NUQTA_PATH } from './nuqta-paths';
import type { NuqtaGlyphProps } from './NuqtaGlyph.types';

// The calligrapher's rhombic dot (docs/07 §5–6, docs/design/motif-nuqta-glyphs.svg). Shape carries
// the state, colour only confirms it: fill = settled, half = underway, hollow = waiting, struck =
// stopped. Never above 16px (the empty-state rhombus is its own drawing). Always decorative: the
// word says it.
export function NuqtaGlyph({ shape, color, size = 12 }: NuqtaGlyphProps) {
  return (
    <Svg
      viewBox="0 0 16 16"
      width={size}
      height={size}
      color={color}
      testID={`nuqta-${shape}`}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {shape === 'fill' ? (
        <Path fill="currentColor" d={NUQTA_PATH.solid} />
      ) : (
        <Path
          fill="none"
          stroke="currentColor"
          strokeWidth={1.5}
          strokeLinejoin="round"
          d={NUQTA_PATH.outline}
        />
      )}
      {shape === 'half' && <Path fill="currentColor" d={NUQTA_PATH.lowerHalf} />}
      {shape === 'struck' && (
        <Path d={NUQTA_PATH.strike} stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" />
      )}
    </Svg>
  );
}
