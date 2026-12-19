import { Animated } from 'react-native';
import { SparkleArt } from '../../lesson-call-icons';
import type { SparkleProps } from './Sparkle.types';
import { useSparkle } from './use-sparkle';

export function Sparkle({ spot, color, still }: SparkleProps) {
  const { opacity } = useSparkle({ spot, still });
  return (
    <Animated.View
      testID={`call-sparkle-${spot.id}`}
      style={{ position: 'absolute', top: spot.top, start: spot.start, opacity }}
    >
      <SparkleArt color={color} />
    </Animated.View>
  );
}
