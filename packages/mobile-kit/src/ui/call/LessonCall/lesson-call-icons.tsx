import { callScreenSize } from '@ab/catalog';
import Svg, { G, Path, Rect } from 'react-native-svg';

// The call screen's small drawings (canvas StyleNight): decorative, so hidden from readers.

interface ArtProps {
  color: string;
}

const hidden = {
  accessibilityElementsHidden: true,
  importantForAccessibility: 'no-hide-descendants',
} as const;
const { rahl, chevrons, sparkle, starBand } = callScreenSize;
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

/** A four-point sparkle. */
export const SparkleArt = ({ color }: ArtProps) => (
  <Svg {...hidden} width={sparkle} height={sparkle} viewBox="0 0 14 14">
    <Path d="M7 0 L8.4 5.6 L14 7 L8.4 8.4 L7 14 L5.6 8.4 L0 7 L5.6 5.6 Z" fill={color} />
  </Svg>
);

const STAR = 16;
const STEP = 44;
const STARS = [0, 1].flatMap((row) =>
  Array.from({ length: 10 }, (_, i) => ({
    x: i * STEP + (row === 0 ? STEP / 2 : 0),
    y: 34 + row * STEP,
  })),
);

/** One eight-point star outline: two squares, the second turned 45°. */
const Star = ({ x, y, color }: ArtProps & { x: number; y: number }) => (
  <G stroke={color} strokeWidth={1} fill="none">
    <Rect x={x - STAR / 2} y={y - STAR / 2} width={STAR} height={STAR} />
    <Rect
      x={x - STAR / 2}
      y={y - STAR / 2}
      width={STAR}
      height={STAR}
      transform={`rotate(45 ${x} ${y})`}
    />
  </G>
);

/** The faint band of eight-point stars along the foot of the screen. */
export const StarBandArt = ({ color }: ArtProps) => (
  <Svg
    {...hidden}
    testID="call-star-band"
    width="100%"
    height={starBand}
    viewBox={`0 0 ${STEP * 9} ${starBand}`}
    preserveAspectRatio="xMidYMax slice"
  >
    {STARS.map((s) => (
      <Star key={`${s.x}-${s.y}`} x={s.x} y={s.y} color={color} />
    ))}
  </Svg>
);
