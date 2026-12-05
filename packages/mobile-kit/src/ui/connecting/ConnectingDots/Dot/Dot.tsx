import { Animated } from 'react-native';
import { SIZE } from '../connecting-dots.motion';
import type { DotProps } from './Dot.types';
import { useDot } from './use-dot';

export function Dot({ index, color, still }: DotProps) {
  const { opacity, translateY } = useDot(index, still);
  return (
    <Animated.View
      testID="connecting-dot"
      style={{
        width: SIZE,
        height: SIZE,
        borderRadius: SIZE / 2,
        backgroundColor: color,
        opacity,
        transform: [{ translateY }],
      }}
    />
  );
}
