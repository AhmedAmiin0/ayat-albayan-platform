import type { Animated } from 'react-native';

export interface DotProps {
  index: number;
  color: string;
  still: boolean;
}

export interface DotMotion {
  opacity: number | Animated.AnimatedInterpolation<number>;
  translateY: number | Animated.AnimatedInterpolation<number>;
}
