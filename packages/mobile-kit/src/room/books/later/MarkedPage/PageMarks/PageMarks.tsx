import { StyleSheet } from 'react-native';
import Svg, { Circle, Rect } from 'react-native-svg';
import { BAND_OPACITY } from '../marked-page.look';
import type { PageMarksProps } from './PageMarks.types';

/** The marks over the page image, in its own pixels: the bands under the rings. */
export function PageMarks({ viewBox, rings, bands }: PageMarksProps) {
  return (
    <Svg
      testID="marked-page-marks"
      viewBox={viewBox}
      width="100%"
      height="100%"
      style={StyleSheet.absoluteFill}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {bands.map((b) => (
        <Rect
          key={b.id}
          testID={`marked-page-band-${b.color}`}
          x={b.x}
          y={b.y}
          width={b.width}
          height={b.height}
          fill={b.fill}
          fillOpacity={BAND_OPACITY}
        />
      ))}
      {rings.map((r) => (
        <Circle
          key={r.id}
          testID={`marked-page-ring-${r.kind}`}
          cx={r.cx}
          cy={r.cy}
          r={r.r}
          stroke={r.stroke}
          strokeWidth={r.strokeWidth}
          strokeDasharray={r.strokeDasharray}
          fill="none"
        />
      ))}
    </Svg>
  );
}
