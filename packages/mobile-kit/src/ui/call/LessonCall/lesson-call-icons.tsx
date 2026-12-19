import { callScreenSize } from '@ab/catalog';
import Svg, { G, Path } from 'react-native-svg';

// The call screen's small drawings (canvas StyleNight): decorative, so hidden from readers.

interface ArtProps {
  color: string;
}

const hidden = {
  accessibilityElementsHidden: true,
  importantForAccessibility: 'no-hide-descendants',
} as const;
const { rahl, chevrons, arcade } = callScreenSize;
const line = { fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

/** A rahl, the folding stand an open mushaf rests on. */
export const RahlIcon = ({ color }: ArtProps) => (
  <Svg {...hidden} width={rahl.width} height={rahl.height} viewBox="0 0 26 22">
    <G {...line} stroke={color} strokeWidth={1.6}>
      <Path d="M13 7 C9 4 5 4 2 5 V13 C5 12 9 12 13 15 C17 12 21 12 24 13 V5 C21 4 17 4 13 7 Z" />
      <Path d="M13 7 V15" />
      <Path d="M6 21 L13 15 L20 21" />
    </G>
  </Svg>
);

/** Three chevrons fading toward the slide's end; drawn pointing left, mirrored for LTR. */
export const ChevronsIcon = ({ color, flip }: ArtProps & { flip: boolean }) => (
  <Svg
    {...hidden}
    testID="join-chevrons"
    width={chevrons.width}
    height={chevrons.height}
    viewBox="0 0 40 24"
    style={{ transform: [{ scaleX: flip ? -1 : 1 }] }}
  >
    <G {...line} stroke={color} strokeWidth={2}>
      <Path d="M14 6l-6 6 6 6" />
      <Path d="M24 6l-6 6 6 6" opacity={0.7} />
      <Path d="M34 6l-6 6 6 6" opacity={0.4} />
    </G>
  </Svg>
);

const COLUMNS = 9;
const ROWS = Math.ceil(arcade.height / arcade.step);

/** One arch tile of the board's pattern, drawn at a tile's corner (x, y). */
const archAt = (x: number, y: number) =>
  `M${x + 4} ${y + 44} V${y + 26} C${x + 4} ${y + 15} ${x + 22} ${y + 6} ${x + 22} ${y + 6} ` +
  `C${x + 22} ${y + 6} ${x + 40} ${y + 15} ${x + 40} ${y + 26} V${y + 44}`;

const ARCADE = Array.from({ length: ROWS * COLUMNS }, (_, i) =>
  archAt((i % COLUMNS) * arcade.step, Math.floor(i / COLUMNS) * arcade.step),
).join(' ');

/** The faint arcade of pointed arches along the foot of the screen. */
export const ArcadeArt = ({ color }: ArtProps) => (
  <Svg
    {...hidden}
    testID="call-arcade"
    width="100%"
    height={arcade.height}
    viewBox={`0 0 ${arcade.step * COLUMNS} ${arcade.height}`}
    preserveAspectRatio="xMidYMax slice"
  >
    <Path d={ARCADE} fill="none" stroke={color} strokeWidth={1} />
  </Svg>
);
