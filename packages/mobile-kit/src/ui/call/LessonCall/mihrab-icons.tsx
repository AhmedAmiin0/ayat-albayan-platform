import type { CallPalette } from '@ab/catalog';
import { callScreenSize } from '@ab/catalog';
import Svg, { Circle, Defs, G, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

// The mihrab's drawings (canvas StyleNight): the arch, the lantern and the rosette. Decorative.

const hidden = {
  accessibilityElementsHidden: true,
  importantForAccessibility: 'no-hide-descendants',
} as const;
const { arch, lantern, rosette } = callScreenSize;
const LANTERN_BOX = `${lantern.left} ${lantern.top} ${lantern.width} ${lantern.height}`;

/** Two nested pointed arches, the inner one fainter. */
export const ArchArt = ({ c }: { c: CallPalette }) => (
  <Svg
    {...hidden}
    testID="mihrab-arch"
    width={arch.width}
    height={arch.height}
    viewBox={`0 0 ${arch.width} ${arch.height}`}
    style={{ position: 'absolute', top: 0, start: 0 }}
  >
    <Path
      d="M8 300 V132 C8 72 58 32 115 6 C172 32 222 72 222 132 V300"
      fill="none"
      stroke={c.gold}
      strokeWidth={1.6}
    />
    <Path
      d="M22 300 V136 C22 82 66 46 115 24 C164 46 208 82 208 136 V300"
      fill="none"
      stroke={c.goldFaint}
      strokeWidth={1}
    />
  </Svg>
);

/** The lantern's halo: a soft radial glow, faded in and out by its parent. */
export const LanternGlowArt = ({ color }: { color: string }) => (
  <Svg {...hidden} width={lantern.width} height={lantern.height} viewBox={LANTERN_BOX}>
    <Defs>
      <RadialGradient id="call-lamp">
        <Stop offset="0" stopColor={color} stopOpacity={0.9} />
        <Stop offset="1" stopColor={color} stopOpacity={0} />
      </RadialGradient>
    </Defs>
    <Circle cx={115} cy={74} r={30} fill="url(#call-lamp)" />
  </Svg>
);

/** The lantern on its chain: cap, glass with a small arch, and finial. */
export const LanternArt = ({ c }: { c: CallPalette }) => (
  <Svg {...hidden} width={lantern.width} height={lantern.height} viewBox={LANTERN_BOX}>
    <Path d="M115 22 V48" stroke={c.gold} strokeWidth={1.2} />
    <Path d="M106 52 H124 L120 48 H110 Z" fill={c.gold} />
    <Path
      d="M104 56 H126 L130 70 L124 92 H106 L100 70 Z"
      fill={c.lanternBody}
      stroke={c.gold}
      strokeWidth={1.4}
    />
    <Path
      d="M110 88 V74 C110 69 115 64 115 64 C115 64 120 69 120 74 V88"
      fill="none"
      stroke={c.gold}
      strokeWidth={0.8}
      opacity={0.6}
    />
    <Path d="M108 92 H122 L115 102 Z" fill={c.gold} />
  </Svg>
);

const square = (side: number, turn: number) => (
  <Rect
    key={turn}
    x={50 - side / 2}
    y={50 - side / 2}
    width={side}
    height={side}
    transform={`rotate(${turn} 50 50)`}
  />
);

/** The eight-point rosette: two squares at 0°/45°, two smaller at 22.5°/67.5°, two circles. */
export const RosetteArt = ({ color }: { color: string }) => (
  <Svg {...hidden} width={rosette} height={rosette} viewBox="0 0 100 100">
    <G stroke={color} strokeWidth={0.8} fill="none">
      {[0, 45].map((turn) => square(60, turn))}
      {[22.5, 67.5].map((turn) => square(44, turn))}
      <Circle cx={50} cy={50} r={20} />
      <Circle cx={50} cy={50} r={47} strokeDasharray="1 3" />
    </G>
  </Svg>
);
