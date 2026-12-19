import { shape } from '@ab/catalog';
import { Animated } from 'react-native';
import type { RingPulseProps } from './RingPulse.types';
import { useRingPulse } from './use-ring-pulse';

/** A ring spreading from the avatar, as a phone rings. Decorative. */
export function RingPulse({ n, color, still }: RingPulseProps) {
  const { scale, opacity } = useRingPulse({ n, still });
  return (
    <Animated.View
      testID={`call-pulse-${n}`}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        position: 'absolute',
        top: 0,
        bottom: 0,
        start: 0,
        end: 0,
        borderRadius: shape.radius.pill,
        borderWidth: shape.stroke.bold,
        borderColor: color,
        opacity,
        transform: [{ scale }],
      }}
    />
  );
}
