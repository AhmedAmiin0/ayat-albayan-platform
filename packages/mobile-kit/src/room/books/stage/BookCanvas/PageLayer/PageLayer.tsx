import { StyleSheet } from 'react-native';
import Svg, { Circle, Rect } from 'react-native-svg';
import {
  BAND_OPACITY,
  BAND_TONE,
  POINTER_RADIUS,
  RING_RADIUS,
  RING_STROKE,
  RING_TONE,
} from '../../../look';
import type { PageLayerProps } from './PageLayer.types';
import { usePageLayer } from './use-page-layer';

/** Bands under the rings, then the live pointers, in the page's own pixels (docs/74, docs/78). */
export function PageLayer(props: PageLayerProps) {
  const l = usePageLayer(props);
  return (
    <Svg
      pointerEvents="none"
      viewBox={`0 0 ${l.w} ${l.h}`}
      style={StyleSheet.absoluteFill}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {l.bands.map((b) => (
        <Rect
          key={b.id}
          testID="book-band"
          x={b.x * l.w}
          y={b.y * l.h}
          width={b.w * l.w}
          height={b.h * l.h}
          fill={l.color[BAND_TONE[b.c]]}
          opacity={BAND_OPACITY}
        />
      ))}
      {l.rings.map((r) => (
        <Circle
          key={r.id}
          testID="book-ring"
          cx={r.x * l.w}
          cy={r.y * l.h}
          r={RING_RADIUS * l.w}
          fill="none"
          stroke={l.color[RING_TONE[r.k]]}
          strokeWidth={RING_STROKE * l.w}
          strokeDasharray={r.dash}
        />
      ))}
      {l.pointers.map((q) => (
        <Circle
          key={q.who}
          testID="book-pointer"
          cx={q.x * l.w}
          cy={q.y * l.h}
          r={POINTER_RADIUS * l.w}
          fill={q.lead ? l.color.lapis : l.color.act}
          opacity={0.7}
        />
      ))}
    </Svg>
  );
}
