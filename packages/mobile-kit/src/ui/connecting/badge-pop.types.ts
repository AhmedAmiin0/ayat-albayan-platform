import type { Animated } from 'react-native';

export interface BadgePop {
  scale: Animated.Value;
  dashOffset: Animated.AnimatedInterpolation<number>;
}
